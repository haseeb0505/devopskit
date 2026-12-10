"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Zap,
  AlertTriangle,
  Flame,
  DollarSign,
  Activity,
  Cpu,
  Moon,
  Sun,
} from "lucide-react";
import {
  POPULAR_MODELS,
  GPUS,
  getModelById,
  getGpuById,
  buildQuantizationTable,
  type PrecisionFormat,
} from "@/lib/calculators/vllmHardware";
import {
  createKvSimState,
  stepKvSim,
  getKvSimMetrics,
  injectTrafficSpike,
  type KvSimConfig,
  type KvSimState,
} from "@/lib/simulators/kvCacheBatching";

const REQ_COLORS = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-cyan-500",
  "bg-pink-500",
  "bg-indigo-500",
  "bg-teal-500",
  "bg-orange-500",
];

const SCENARIOS: { label: string; badge: string; config: KvSimConfig; spike?: number }[] = [
  {
    label: "vLLM Continuous Batching",
    badge: "Healthy",
    config: {
      modelId: "llama-3.3-70b",
      gpuId: "h100-80gb",
      precision: "awq-4bit",
      kvQuant: "fp8",
      tensorParallel: 1,
      batchingMode: "continuous",
      maxBatchSize: 16,
      arrivalRateRps: 2.2,
      avgPromptTokens: 2048,
      avgOutputTokens: 280,
    },
    spike: 6,
  },
  {
    label: "Static Batching Waste",
    badge: "Bubble Tax",
    config: {
      modelId: "llama-3.3-70b",
      gpuId: "h100-80gb",
      precision: "awq-4bit",
      kvQuant: "fp8",
      tensorParallel: 1,
      batchingMode: "static",
      maxBatchSize: 12,
      arrivalRateRps: 2.2,
      avgPromptTokens: 2048,
      avgOutputTokens: 280,
    },
    spike: 8,
  },
  {
    label: "KV Cache Eviction Storm",
    badge: "OOM Pressure",
    config: {
      modelId: "qwen3-32b",
      gpuId: "rtx-4090",
      precision: "awq-4bit",
      kvQuant: "fp16",
      tensorParallel: 1,
      batchingMode: "continuous",
      maxBatchSize: 20,
      arrivalRateRps: 3.5,
      avgPromptTokens: 2048,
      avgOutputTokens: 900,
    },
    spike: 10,
  },
];

export default function KvCacheBatchingSimulator() {
  const searchParams = useSearchParams();
  const [config, setConfig] = useState<KvSimConfig>(SCENARIOS[0].config);
  const [sim, setSim] = useState<KvSimState>(() => {
    let s = createKvSimState(SCENARIOS[0].config, 42);
    s = injectTrafficSpike(s, 6);
    for (let i = 0; i < 6; i++) s = stepKvSim(s, 0.25);
    return s;
  });
  const [running, setRunning] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(1);
  const [darkCanvas, setDarkCanvas] = useState<boolean>(true);
  const [spikeFlash, setSpikeFlash] = useState<boolean>(false);

  // Support deep links from /vram/{model} and /vram/{model}/{gpu} pages (reactive to Next.js <Link> navigation)
  useEffect(() => {
    const m = searchParams.get("model") ?? "";
    const g = searchParams.get("gpu") ?? "";
    const p = searchParams.get("prec") ?? "";
    const tp = Number(searchParams.get("tp") ?? "0") || 0;
    if (!m && !g && !p && !tp) return;

    const model = (m && getModelById(m)) || getModelById(SCENARIOS[0].config.modelId)!;
    const prec: PrecisionFormat =
      p === "fp16" || p === "fp8" || p === "awq-4bit" || p === "gptq-4bit" || p === "gguf-q4"
        ? p
        : "awq-4bit";

    let gpuId = g && getGpuById(g) ? g : SCENARIOS[0].config.gpuId;
    let tensorParallel = [1, 2, 4, 8].includes(tp) ? tp : SCENARIOS[0].config.tensorParallel;

    // If only ?model= was passed, auto-pick a GPU & TP that fits without OOM
    if (!g || !tp) {
      const preferredOrder = g && getGpuById(g) ? [getGpuById(g)!] : [
        getGpuById("h100-80gb")!,
        getGpuById("h200-141gb")!,
        getGpuById("mi300x-192gb")!,
        ...GPUS,
      ];
      for (const candidateGpu of preferredOrder) {
        const row = buildQuantizationTable(model, candidateGpu).find((r) => r.precision === prec);
        if (row?.minGpus) {
          gpuId = candidateGpu.id;
          tensorParallel = row.minGpus;
          break;
        }
      }
    }

    const next: KvSimConfig = {
      ...SCENARIOS[0].config,
      modelId: model.id,
      gpuId,
      precision: prec,
      tensorParallel,
    };

    let fresh = createKvSimState(next, 42);
    fresh = injectTrafficSpike(fresh, 6);
    for (let i = 0; i < 5; i++) fresh = stepKvSim(fresh, 0.25);
    setConfig(next);
    setSim(fresh);
  }, [searchParams]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSim((prev) => stepKvSim(prev, 0.2 * speed));
    }, 180);
    return () => window.clearInterval(id);
  }, [running, speed]);

  const applyConfig = (next: KvSimConfig, spikeCount = 0) => {
    setConfig(next);
    setSim((prev) => {
      // Keep running seamlessly when toggling scheduling/arrival params, reset when changing hardware
      const hwChanged =
        prev.config.modelId !== next.modelId ||
        prev.config.gpuId !== next.gpuId ||
        prev.config.precision !== next.precision ||
        prev.config.tensorParallel !== next.tensorParallel;
      if (hwChanged || spikeCount > 0) {
        let fresh = createKvSimState(next, 42);
        if (spikeCount > 0) fresh = injectTrafficSpike(fresh, spikeCount);
        return fresh;
      }
      return { ...prev, config: next };
    });
  };

  const { metrics, cells } = getKvSimMetrics(sim);
  const recentPreempt = sim.timeSec - sim.lastPreemptAt < 2.0;

  // Mini SVG sparkline for throughput history
  const maxTp = Math.max(50, ...sim.throughputHistory);
  const sparkPoints = sim.throughputHistory
    .map((v, i) => {
      const x = (i / Math.max(1, sim.throughputHistory.length - 1)) * 120;
      const y = 28 - (v / maxTp) * 24;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div className="space-y-6">
      {/* Scenarios + Transport Bar */}
      <div className="bg-slate-900 text-slate-100 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {running ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSim((s) => stepKvSim(s, 0.25));
            }}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium"
            title="Step 0.25s"
          >
            <StepForward className="h-3.5 w-3.5" /> Step
          </button>
          <button
            type="button"
            onClick={() => {
              setSim((prev) => stepKvSim(injectTrafficSpike(prev, 12), 0.05));
              setSpikeFlash(true);
              window.setTimeout(() => setSpikeFlash(false), 650);
            }}
            className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              spikeFlash
                ? "bg-rose-500 text-white scale-95"
                : "bg-amber-500 hover:bg-amber-400 text-slate-950"
            }`}
          >
            <Flame className="h-3.5 w-3.5" /> {spikeFlash ? "Spiked +12!" : "+12 Spike"}
          </button>
          <button
            type="button"
            onClick={() => setSim(createKvSimState(config, 42))}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <div className="flex items-center rounded-lg bg-slate-800 p-0.5 text-[11px] font-mono">
            {[1, 2, 4].map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`px-2 py-1 rounded ${speed === sp ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}
              >
                {sp}×
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setDarkCanvas((d) => !d)}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200"
            title="Toggle dark/light simulator canvas"
          >
            {darkCanvas ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-blue-300" />}
            <span>{darkCanvas ? "Light" : "Dark"}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono text-slate-400 uppercase">Presets:</span>
          {SCENARIOS.map((sc) => (
            <button
              key={sc.label}
              type="button"
              onClick={() => {
                applyConfig(sc.config, sc.spike ?? 6);
                setRunning(true);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 transition-colors"
            >
              {sc.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live FinOps + Performance Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-slate-500">
            <span>Live Cost / 1M Output</span>
            <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
            {metrics.costPer1MOutputTokens > 0 ? `$${metrics.costPer1MOutputTokens.toFixed(2)}` : "Idle"}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            GPU: ${metrics.hourlyGpuCost.toFixed(2)}/hr • API ref: ~$2.00/1M
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-slate-500">
            <span>Aggregate Throughput</span>
            <Activity className="h-3.5 w-3.5 text-blue-600" />
          </div>
          <div className="flex items-end justify-between mt-1">
            <div>
              <div className="text-2xl font-extrabold font-mono text-blue-700">
                {metrics.aggregateTokPerSec} <span className="text-xs font-normal text-slate-500">tok/s</span>
              </div>
              <div className="text-[11px] text-slate-500">
                ~{metrics.perStreamTokPerSec} tok/s per user
              </div>
            </div>
            {sim.throughputHistory.length > 2 && (
              <svg width="120" height="30" className="shrink-0 hidden sm:block" aria-hidden="true">
                <polyline
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="2"
                  points={sparkPoints}
                />
              </svg>
            )}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-slate-500">
            <span>KV Cache Utilization</span>
            <Cpu className="h-3.5 w-3.5 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
            {metrics.kvUtilizationPct}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {metrics.kvUsedGiB} / {metrics.kvBudgetGiB} GiB
            {metrics.kvWastedGiB > 0 && (
              <span className="text-amber-700 font-semibold"> ({metrics.kvWastedGiB} GiB wasted)</span>
            )}
          </div>
        </div>

        <div
          className={`p-4 rounded-2xl border shadow-xs transition-colors ${
            recentPreempt
              ? "bg-rose-50 border-rose-300"
              : "bg-white border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-slate-500">
            <span>Preemptions / Queue</span>
            <AlertTriangle className={`h-3.5 w-3.5 ${metrics.preemptionCount > 0 ? "text-rose-600" : "text-slate-400"}`} />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
            <span className={metrics.preemptionCount > 0 ? "text-rose-700" : ""}>
              {metrics.preemptionCount}
            </span>
            <span className="text-sm font-normal text-slate-400"> / {sim.queue.length} queued</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Done: {metrics.completedCount} • Avg TTFT: {metrics.avgTtftSec}s
          </div>
        </div>
      </div>

      {/* Main Visual Stage: VRAM Block Grid + Active Batch Lanes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 96-Block PagedAttention GPU VRAM Map */}
        <div
          className={`lg:col-span-7 rounded-2xl border p-5 space-y-4 transition-colors ${
            darkCanvas
              ? "bg-[#0b1120] border-slate-800 text-slate-100 shadow-lg"
              : "bg-white border-slate-200 text-slate-900"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className={`text-base font-bold ${darkCanvas ? "text-white" : "text-slate-900"}`}>
                Live GPU VRAM Map ({metrics.totalVramGiB} GiB — PagedAttention Blocks)
              </h2>
              <p className={`text-xs ${darkCanvas ? "text-slate-400" : "text-slate-500"}`}>
                Weights: {metrics.weightsGiB} GiB • CUDA: {metrics.cudaOverheadGiB} GiB • Free KV pool:{" "}
                {metrics.kvBudgetGiB} GiB (~{metrics.tokensPerBlock.toLocaleString()} tok/block)
              </p>
            </div>
            <span
              className={`text-xs font-mono px-2 py-0.5 rounded ${
                darkCanvas ? "bg-slate-800 text-cyan-300 border border-slate-700" : "bg-slate-100 text-slate-700"
              }`}
            >
              t = {sim.timeSec.toFixed(1)}s
            </span>
          </div>

          {metrics.isOomConfig ? (
            <div className="p-6 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-sm">
              <strong>Out of Memory (OOM):</strong> Model weights ({metrics.weightsGiB} GiB) + CUDA overhead exceed{" "}
              {metrics.totalVramGiB} GiB VRAM. Switch to 4-bit quantization, a larger GPU, or increase Tensor Parallelism.
            </div>
          ) : (
            <div className="grid grid-cols-12 gap-1.5" role="img" aria-label="GPU VRAM PagedAttention block allocation grid">
              {cells.map((cell, idx) => {
                if (cell.kind === "weight") {
                  return (
                    <div
                      key={idx}
                      title="Static model weights & CUDA runtime"
                      className={`h-6 rounded border ${
                        darkCanvas ? "bg-slate-800 border-slate-700" : "bg-slate-800 border-slate-700"
                      }`}
                    />
                  );
                }
                if (cell.kind === "kv") {
                  return (
                    <div
                      key={idx}
                      title={`Request #${cell.requestId} KV cache block`}
                      className={`h-6 rounded ${REQ_COLORS[(cell.colorIndex ?? 0) % REQ_COLORS.length]} ${
                        darkCanvas ? "shadow-[0_0_8px_rgba(56,189,248,0.35)]" : ""
                      } transition-colors duration-150`}
                    />
                  );
                }
                if (cell.kind === "wasted") {
                  return (
                    <div
                      key={idx}
                      title={`Request #${cell.requestId} finished, still holding KV block (static batching waste)`}
                      className="h-6 rounded bg-amber-400 border border-amber-500 opacity-90"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(120,53,15,0.45) 3px, rgba(120,53,15,0.45) 6px)",
                      }}
                    />
                  );
                }
                return (
                  <div
                    key={idx}
                    title="Free KV cache block"
                    className={`h-6 rounded border border-dashed ${
                      darkCanvas ? "bg-slate-900/80 border-slate-700/80" : "bg-slate-100 border-slate-300"
                    }`}
                  />
                );
              })}
            </div>
          )}

          {/* Legend */}
          <div className={`flex flex-wrap items-center gap-4 text-[11px] pt-1 ${darkCanvas ? "text-slate-300" : "text-slate-600"}`}>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-slate-800 border border-slate-600 inline-block" /> Weights ({metrics.weightBlocks} blk)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-blue-500 inline-block" /> Active KV ({metrics.kvBlocksUsed} blk)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-amber-400 border border-amber-600 inline-block" /> Static Bubble Waste ({metrics.kvBlocksWasted} blk)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className={`h-3 w-3 rounded border border-dashed inline-block ${darkCanvas ? "bg-slate-900 border-slate-600" : "bg-slate-100 border-slate-400"}`} /> Free KV
            </span>
          </div>
        </div>

        {/* Right: Active Batch Lanes */}
        <div
          className={`lg:col-span-5 rounded-2xl border p-5 flex flex-col justify-between space-y-4 transition-colors ${
            darkCanvas
              ? "bg-[#0b1120] border-slate-800 text-slate-100 shadow-lg"
              : "bg-white border-slate-200 text-slate-900"
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <h2 className={`text-base font-bold ${darkCanvas ? "text-white" : "text-slate-900"}`}>
                  Active Batch ({sim.running.length} / {config.maxBatchSize})
                </h2>
                {sim.queue.length > 0 && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 font-bold">
                    +{sim.queue.length} QUEUED
                  </span>
                )}
              </div>
              <span
                className={`text-[11px] font-mono px-2 py-0.5 rounded font-semibold ${
                  darkCanvas ? "bg-blue-500/20 text-blue-300 border border-blue-500/30" : "bg-blue-50 text-blue-700"
                }`}
              >
                {config.batchingMode === "continuous" ? "Continuous (vLLM)" : "Static Batching"}
              </span>
            </div>

            {sim.running.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">
                Waiting for requests... click <strong>+12 Spike</strong> or raise arrival rate.
              </p>
            ) : (
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {sim.running.slice(0, 12).map((req) => {
                  const pct = Math.min(100, Math.round((req.generatedTokens / req.targetOutputTokens) * 100));
                  return (
                    <div key={req.id} className="text-xs space-y-1">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className={`flex items-center gap-1.5 font-semibold ${darkCanvas ? "text-slate-200" : "text-slate-700"}`}>
                          <span className={`h-2.5 w-2.5 rounded-full ${REQ_COLORS[req.colorIndex % REQ_COLORS.length]}`} />
                          #{req.id} ({req.promptTokens}p + {Math.floor(req.generatedTokens)}/{req.targetOutputTokens}g)
                        </span>
                        {req.parked ? (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 font-semibold">
                            STALLED
                          </span>
                        ) : (
                          <span className={darkCanvas ? "text-slate-400" : "text-slate-500"}>{pct}%</span>
                        )}
                      </div>
                      <div className={`h-2 rounded-full overflow-hidden ${darkCanvas ? "bg-slate-800" : "bg-slate-100"}`}>
                        <div
                          className={`h-full transition-all duration-150 ${
                            req.parked ? "bg-amber-400" : REQ_COLORS[req.colorIndex % REQ_COLORS.length]
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                {sim.running.length > 12 && (
                  <div className="text-[11px] text-slate-400 font-mono text-center pt-1">
                    +{sim.running.length - 12} more active streams...
                  </div>
                )}
              </div>
            )}
          </div>

          <div
            className={`pt-3 border-t flex items-center justify-between text-xs font-mono ${
              darkCanvas ? "border-slate-800 text-slate-400" : "border-slate-100 text-slate-500"
            }`}
          >
            <span>Waiting queue: <strong className={darkCanvas ? "text-white" : "text-slate-800"}>{sim.queue.length}</strong></span>
            <span>Output: <strong className={darkCanvas ? "text-white" : "text-slate-800"}>{metrics.totalOutputTokens.toLocaleString()} tok</strong></span>
          </div>
        </div>
      </div>

      {/* Interactive Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-xs">
        <div className="space-y-3">
          <label className="block font-semibold text-slate-800">
            Batching Scheduler
            <div className="grid grid-cols-2 gap-1.5 mt-1.5">
              {(["continuous", "static"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => applyConfig({ ...config, batchingMode: mode })}
                  className={`py-1.5 px-2 rounded-lg border font-semibold transition-colors ${
                    config.batchingMode === mode
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {mode === "continuous" ? "Continuous" : "Static"}
                </button>
              ))}
            </div>
          </label>

          <label className="block font-semibold text-slate-800">
            KV Cache Dtype
            <div className="grid grid-cols-2 gap-1.5 mt-1.5">
              {(["fp8", "fp16"] as const).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => applyConfig({ ...config, kvQuant: q })}
                  className={`py-1.5 px-2 rounded-lg border font-mono font-semibold transition-colors ${
                    config.kvQuant === q
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {q.toUpperCase()}
                </button>
              ))}
            </div>
          </label>
        </div>

        <div className="space-y-3">
          <label className="block font-semibold text-slate-800">
            Model
            <select
              value={config.modelId}
              onChange={(e) => applyConfig({ ...config, modelId: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-900"
            >
              {POPULAR_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.shortName} ({m.parametersB}B)
                </option>
              ))}
            </select>
          </label>

          <label className="block font-semibold text-slate-800">
            GPU &amp; Weight Precision
            <div className="grid grid-cols-2 gap-1.5 mt-1.5">
              <select
                value={config.gpuId}
                onChange={(e) => applyConfig({ ...config, gpuId: e.target.value })}
                className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 font-mono text-xs text-slate-900"
              >
                {GPUS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.shortName}
                  </option>
                ))}
              </select>
              <select
                value={config.precision}
                onChange={(e) => applyConfig({ ...config, precision: e.target.value as PrecisionFormat })}
                className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 font-mono text-xs text-slate-900"
              >
                <option value="awq-4bit">AWQ 4-bit</option>
                <option value="fp8">FP8</option>
                <option value="fp16">FP16</option>
              </select>
            </div>
          </label>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between font-semibold text-slate-800 mb-1">
              <span>Arrival Rate</span>
              <span className="font-mono text-blue-700">{config.arrivalRateRps.toFixed(1)} req/s</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={8}
              step={0.5}
              value={config.arrivalRateRps}
              onChange={(e) => applyConfig({ ...config, arrivalRateRps: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </div>

          <div>
            <div className="flex justify-between font-semibold text-slate-800 mb-1">
              <span>Tensor Parallelism (GPUs)</span>
              <span className="font-mono text-blue-700">{config.tensorParallel}×</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[1, 2, 4, 8].map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => applyConfig({ ...config, tensorParallel: tp })}
                  className={`py-1 rounded border font-mono font-semibold ${
                    config.tensorParallel === tp
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  {tp}×
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between font-semibold text-slate-800 mb-1">
              <span>Avg Prompt Length</span>
              <span className="font-mono text-blue-700">{config.avgPromptTokens.toLocaleString()} tok</span>
            </div>
            <input
              type="range"
              min={512}
              max={16384}
              step={512}
              value={config.avgPromptTokens}
              onChange={(e) => applyConfig({ ...config, avgPromptTokens: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </div>

          <div>
            <div className="flex justify-between font-semibold text-slate-800 mb-1">
              <span>Max Batch Size</span>
              <span className="font-mono text-blue-700">{config.maxBatchSize}</span>
            </div>
            <input
              type="range"
              min={2}
              max={32}
              step={2}
              value={config.maxBatchSize}
              onChange={(e) => applyConfig({ ...config, maxBatchSize: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Guided "Try this" Experiments */}
      <div className="p-4 rounded-xl bg-slate-900 text-slate-200 border border-slate-800 text-xs space-y-2">
        <div className="flex items-center gap-2 font-bold text-cyan-300 uppercase tracking-wider text-[11px] font-mono">
          <Zap className="h-3.5 w-3.5" />
          <span>Try these 3 experiments</span>
        </div>
        <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 text-slate-300">
          <li>
            <strong className="text-white">1. Static bubble tax:</strong> Flip Scheduler to <em>Static</em> — watch
            fast requests turn amber and hold VRAM while waiting for stragglers, raising $/1M tokens.
          </li>
          <li>
            <strong className="text-white">2. Trigger preemptions:</strong> Click <em>KV Cache Eviction Storm</em>,
            then hit <em>+12 Spike</em> — watch VRAM hit 100% and evictions climb.
          </li>
          <li>
            <strong className="text-white">3. Double KV headroom:</strong> During an eviction storm, switch{" "}
            <em>KV Cache Dtype</em> from FP16 to <strong>FP8</strong> and watch preemptions stop instantly.
          </li>
        </ul>
      </div>
    </div>
  );
}
