"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Flame,
  Moon,
  Sun,
  Box,
  Layers,
  AlertTriangle,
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
import {
  drawGridFloor,
  drawPrism,
  drawLink3D,
  drawGlowingOrb,
  drawLabelPill,
  type IsoCamera,
} from "@/lib/simulators/isoCanvas";
import TelemetryChart from "./TelemetryChart";
import EventLog from "./EventLog";

const SCENARIOS: { label: string; config: KvSimConfig; spike?: number }[] = [
  {
    label: "vLLM Continuous",
    config: {
      modelId: "llama-3.3-70b",
      gpuId: "h100-80gb",
      precision: "awq-4bit",
      kvQuant: "fp8",
      tensorParallel: 1,
      batchingMode: "continuous",
      maxBatchSize: 16,
      arrivalRateRps: 2.5,
      avgPromptTokens: 2048,
      avgOutputTokens: 280,
    },
    spike: 6,
  },
  {
    label: "Static Waste",
    config: {
      modelId: "llama-3.3-70b",
      gpuId: "h100-80gb",
      precision: "awq-4bit",
      kvQuant: "fp8",
      tensorParallel: 1,
      batchingMode: "static",
      maxBatchSize: 12,
      arrivalRateRps: 2.5,
      avgPromptTokens: 2048,
      avgOutputTokens: 280,
    },
    spike: 8,
  },
  {
    label: "KV Eviction Storm",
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
    for (let i = 0; i < 8; i++) s = stepKvSim(s, 0.25);
    return s;
  });
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [dark, setDark] = useState(true);
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [spikeFlash, setSpikeFlash] = useState(false);

  // Orbit camera state (drag to rotate, double-click to reset)
  const camRef = useRef({ yaw: 0.68, pitch: 0.56, dragging: false, lastX: 0, lastY: 0 });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<KvSimState>(sim);
  const viewModeRef = useRef(viewMode);
  const darkRef = useRef(dark);
  const runningRef = useRef(running);
  const speedRef = useRef(speed);
  simRef.current = sim;
  viewModeRef.current = viewMode;
  darkRef.current = dark;
  runningRef.current = running;
  speedRef.current = speed;

  // Deep-link pre-fill from /vram/{model} and /vram/{model}/{gpu}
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

    if (!g || !tp) {
      const preferredOrder = g && getGpuById(g)
        ? [getGpuById(g)!]
        : [getGpuById("h100-80gb")!, getGpuById("h200-141gb")!, getGpuById("mi300x-192gb")!, ...GPUS];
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
    for (let i = 0; i < 6; i++) fresh = stepKvSim(fresh, 0.25);
    setConfig(next);
    setSim(fresh);
  }, [searchParams]);

  // Simulation tick loop
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSim((prev) => stepKvSim(prev, 0.2 * speed));
    }, 180);
    return () => window.clearInterval(id);
  }, [running, speed]);

  // 60fps 3D/2D isometric canvas animation loop (respects Play/Pause and 0.5x/1x/2x/4x speed)
  useEffect(() => {
    let rafId = 0;
    let lastFrameMs = performance.now();
    let animTimeSec = 0;
    const render = (nowMs: number) => {
      const dtSec = Math.min(0.1, Math.max(0, (nowMs - lastFrameMs) * 0.001));
      lastFrameMs = nowMs;
      if (runningRef.current) {
        animTimeSec += dtSec * speedRef.current;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(320, Math.floor(rect.width));
        const h = Math.max(280, Math.floor(rect.height));
        if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
          canvas.width = w * dpr;
          canvas.height = h * dpr;
        }
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const isDark = darkRef.current;
          ctx.fillStyle = isDark ? "#081020" : "#f8fafc";
          ctx.fillRect(0, 0, w, h);

          const cam: IsoCamera = {
            cx: w * 0.5,
            cy: h * 0.58,
            scale: Math.min(w, h) * 0.115,
            yaw: camRef.current.yaw,
            pitch: camRef.current.pitch,
            mode: viewModeRef.current,
          };

          const state = simRef.current;
          const { metrics } = getKvSimMetrics(state);
          const t = animTimeSec;

          // 1. Glowing grid floor
          drawGridFloor(ctx, cam, 5, 1, isDark);

          // Coordinates in 3D world space: Users (-3.6, 0, 0.5) -> Scheduler (-1.2, 0, 0.2) -> 8 KV HBM Towers (x = 1.6..2.8, z = -2.8..2.8)
          const usersPos = { x: -3.5, y: 0.35, z: 0.4 };
          const schedPos = { x: -1.1, y: 0.45, z: 0.1 };

          // 2. Floor links
          drawLink3D(ctx, cam, { ...usersPos, y: 0.12 }, { ...schedPos, y: 0.12 }, "rgba(56, 189, 248, 0.45)", 2);

          const towerCount = 8;
          const towerPositions = Array.from({ length: towerCount }, (_, i) => ({
            x: 1.9 + (i % 2) * 1.15,
            z: -2.4 + Math.floor(i / 2) * 1.6 + (i % 2) * 0.4,
          }));

          for (const tp of towerPositions) {
            drawLink3D(
              ctx,
              cam,
              { ...schedPos, y: 0.12 },
              { x: tp.x, y: 0.12, z: tp.z },
              state.config.batchingMode === "continuous"
                ? "rgba(56, 189, 248, 0.28)"
                : "rgba(245, 158, 11, 0.28)",
              1.3
            );
          }

          // 3. Draw Users Node & vLLM Scheduler Node
          drawPrism(ctx, cam, usersPos.x, usersPos.z, 0.85, 0.85, 0.55, {
            top: "#94a3b8",
            left: "#475569",
            right: "#64748b",
            stroke: "rgba(255,255,255,0.15)",
          });

          drawPrism(ctx, cam, schedPos.x, schedPos.z, 1.05, 0.9, 0.72, {
            top: "#a855f7",
            left: "#6b21a8",
            right: "#7e22ce",
            stroke: "rgba(255,255,255,0.2)",
            glow: "rgba(168, 85, 247, 0.5)",
          });

          // 4. Draw 8 3D GPU HBM / KV Cache Towers (sorted back-to-front by projected depth)
          const recentPreempt = state.timeSec - state.lastPreemptAt < 1.8;
          const weightFrac = Math.min(0.75, metrics.weightBlocks / metrics.blockCountTotal);
          const kvFrac = metrics.kvUtilizationPct / 100;
          const wastedFrac =
            metrics.kvBlocksAvailable > 0 ? metrics.kvBlocksWasted / metrics.kvBlocksAvailable : 0;

          const towersWithData = towerPositions.map((tp, idx) => {
            // Vary slight per-shard KV fill based on active running streams so towers feel alive
            const req = state.running[idx];
            const localFill = req
              ? Math.min(1, 0.35 + (req.generatedTokens / Math.max(1, req.targetOutputTokens)) * 0.65)
              : kvFrac * 0.75;
            const isParked = Boolean(req?.parked);
            return { ...tp, idx, localFill, isParked, hasReq: Boolean(req) };
          });

          for (const tw of towersWithData) {
            const totalH = 2.6;
            const weightH = Math.max(0.35, totalH * weightFrac * 0.7);
            const availH = totalH - weightH;
            const activeH = metrics.isOomConfig ? availH : Math.max(0.08, availH * Math.max(kvFrac * 0.6, tw.localFill * kvFrac));

            // Base static weights slab
            drawPrism(ctx, cam, tw.x, tw.z, 0.72, 0.72, weightH, {
              top: "#334155",
              left: "#1e293b",
              right: "#0f172a",
              stroke: "rgba(148,163,184,0.2)",
            });

            // Rising KV Cache stack
            const isHot = metrics.isOomConfig || recentPreempt || metrics.kvUtilizationPct >= 92;
            const kvColors = isHot
              ? { top: "#fb7185", left: "#be123c", right: "#e11d48", glow: "rgba(244,63,94,0.6)" }
              : tw.isParked || wastedFrac > 0.25
                ? { top: "#fbbf24", left: "#b45309", right: "#d97706", glow: "rgba(245,158,11,0.45)" }
                : { top: "#38bdf8", left: "#0369a1", right: "#0284c7", glow: "rgba(56,189,248,0.45)" };

            drawPrism(
              ctx,
              cam,
              tw.x,
              tw.z,
              0.72,
              0.72,
              activeH,
              { ...kvColors, stroke: "rgba(255,255,255,0.18)" },
              weightH
            );
          }

          // 5. Animated glowing request / token orbs flowing Users -> Scheduler -> GPU Towers
          const activeStreams = Math.min(10, Math.max(1, state.running.length));
          for (let i = 0; i < activeStreams; i++) {
            const u = (t * 0.75 + i / activeStreams) % 1;
            const orbX = usersPos.x + (schedPos.x - usersPos.x) * u;
            const orbZ = usersPos.z + (schedPos.z - usersPos.z) * u;
            drawGlowingOrb(ctx, cam, { x: orbX, y: 0.24 + Math.sin(u * Math.PI) * 0.22, z: orbZ }, 3.8, "#38bdf8");

            const target = towerPositions[i % towerPositions.length];
            const v = (t * 0.9 + i * 0.17) % 1;
            const tx = schedPos.x + (target.x - schedPos.x) * v;
            const tz = schedPos.z + (target.z - schedPos.z) * v;
            const orbColor = recentPreempt
              ? "#fb7185"
              : state.config.batchingMode === "static" && state.running[i]?.parked
                ? "#fbbf24"
                : "#34d399";
            drawGlowingOrb(ctx, cam, { x: tx, y: 0.24 + Math.sin(v * Math.PI) * 0.25, z: tz }, 3.5, orbColor);
          }

          // 6. Floating label pills
          const modelShort = getModelById(state.config.modelId)?.shortName ?? state.config.modelId;
          const gpuShort = getGpuById(state.config.gpuId)?.shortName ?? state.config.gpuId;
          drawLabelPill(ctx, cam, { x: usersPos.x, y: 0.9, z: usersPos.z }, "Users", `${state.config.arrivalRateRps} req/s`, isDark);
          drawLabelPill(
            ctx,
            cam,
            { x: schedPos.x, y: 1.05, z: schedPos.z },
            "vLLM Scheduler",
            state.config.batchingMode === "continuous" ? "continuous" : "static batch",
            isDark
          );
          drawLabelPill(
            ctx,
            cam,
            { x: 2.5, y: 2.85, z: -0.6 },
            `${state.config.tensorParallel}× ${gpuShort} (${metrics.totalVramGiB}G)`,
            `${modelShort} · KV ${metrics.kvUtilizationPct}%`,
            isDark
          );
        }
      }
      rafId = window.requestAnimationFrame(render);
    };
    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const applyConfig = (next: KvSimConfig, spikeCount = 0, eventText?: string) => {
    setConfig(next);
    setSim((prev) => {
      const hwChanged =
        prev.config.modelId !== next.modelId ||
        prev.config.gpuId !== next.gpuId ||
        prev.config.precision !== next.precision ||
        prev.config.tensorParallel !== next.tensorParallel;
      if (hwChanged || spikeCount > 0) {
        let fresh = createKvSimState(next, 42);
        if (spikeCount > 0) fresh = injectTrafficSpike(fresh, spikeCount);
        for (let i = 0; i < 4; i++) fresh = stepKvSim(fresh, 0.2);
        return fresh;
      }
      const events = eventText
        ? [{ id: prev.nextEventId, timeSec: prev.timeSec, kind: "info" as const, text: eventText }, ...prev.events].slice(0, 14)
        : prev.events;
      return { ...prev, config: next, events, nextEventId: prev.nextEventId + (eventText ? 1 : 0) };
    });
  };

  const { metrics } = getKvSimMetrics(sim);
  const recentPreempt = sim.timeSec - sim.lastPreemptAt < 2.0;

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 space-y-5 transition-colors ${
        dark ? "bg-[#070d1a] border-slate-800 text-slate-100 shadow-xl" : "bg-slate-50 border-slate-200 text-slate-900"
      }`}
    >
      {/* Unified Top Cockpit Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/70">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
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
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer border ${
              dark ? "bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-200" : "bg-white border-slate-300 hover:bg-slate-100 text-slate-700"
            }`}
          >
            <StepForward className="h-3.5 w-3.5" /> Step
          </button>
          <div className={`flex items-center rounded-lg p-0.5 text-[11px] font-mono border ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}>
            {[0.5, 1, 2, 4].map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`px-2 py-1 rounded cursor-pointer ${speed === sp ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"}`}
              >
                {sp === 0.5 ? "½×" : `${sp}×`}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer border ${
              dark ? "bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-200" : "bg-white border-slate-300 hover:bg-slate-100 text-slate-700"
            }`}
          >
            {dark ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-blue-600" />}
            <span>{dark ? "Light" : "Dark"}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {SCENARIOS.map((sc) => (
            <button
              key={sc.label}
              type="button"
              onClick={() => {
                applyConfig(sc.config, sc.spike ?? 6);
                setRunning(true);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                dark
                  ? "bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200"
                  : "bg-white hover:bg-slate-100 border-slate-300 text-slate-700"
              }`}
            >
              {sc.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 12-Col Cockpit: Left 8 (3D Canvas + KPI Bar + 60s Chart + Event Log) | Right 4 (Controls + Try This) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT 8 COLS */}
        <div className="lg:col-span-8 space-y-4">
          {/* 3D/2D Canvas Card with Integrated KPI Footer */}
          <div className={`rounded-xl border overflow-hidden ${dark ? "bg-[#081020] border-slate-800" : "bg-white border-slate-200"}`}>
            {/* Canvas Top Overlay Bar */}
            <div className={`px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b ${dark ? "border-slate-800/80" : "border-slate-100"}`}>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400 font-medium">View</span>
                <div className={`inline-flex rounded-lg p-0.5 border ${dark ? "bg-slate-900 border-slate-700" : "bg-slate-100 border-slate-200"}`}>
                  {(["2d", "3d"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setViewMode(m)}
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold uppercase cursor-pointer ${
                        viewMode === m ? "bg-cyan-500 text-slate-950" : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {m === "3d" ? <Box className="h-3 w-3" /> : <Layers className="h-3 w-3" />}
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <span className="text-[11px] text-slate-500 font-mono">
                {viewMode === "3d" ? "drag to turn · double-click to reset" : "top-down 2D view"} · t={sim.timeSec.toFixed(1)}s
              </span>
            </div>

            {/* Interactive 60fps Canvas */}
            <div className="relative h-[340px] w-full select-none">
              <canvas
                ref={canvasRef}
                className="w-full h-full block cursor-grab active:cursor-grabbing"
                onPointerDown={(e) => {
                  camRef.current.dragging = true;
                  camRef.current.lastX = e.clientX;
                  camRef.current.lastY = e.clientY;
                  (e.target as HTMLElement).setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!camRef.current.dragging || viewMode !== "3d") return;
                  const dx = e.clientX - camRef.current.lastX;
                  const dy = e.clientY - camRef.current.lastY;
                  camRef.current.lastX = e.clientX;
                  camRef.current.lastY = e.clientY;
                  camRef.current.yaw += dx * 0.008;
                  camRef.current.pitch = Math.max(0.25, Math.min(1.25, camRef.current.pitch + dy * 0.006));
                }}
                onPointerUp={() => {
                  camRef.current.dragging = false;
                }}
                onDoubleClick={() => {
                  camRef.current.yaw = 0.68;
                  camRef.current.pitch = 0.56;
                }}
              />
              {metrics.isOomConfig && (
                <div className="absolute inset-x-4 bottom-3 p-3 rounded-lg bg-rose-950/90 border border-rose-500/60 text-rose-200 text-xs flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                  <span>
                    <strong>OOM:</strong> Weights ({metrics.weightsGiB} GiB) exceed {metrics.totalVramGiB} GiB VRAM. Switch to 4-bit or raise TP.
                  </span>
                </div>
              )}
            </div>

            {/* Integrated 5-Column KPI Footer Strip */}
            <div className={`grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x border-t ${dark ? "divide-slate-800 border-slate-800 bg-[#0b1324]" : "divide-slate-200 border-slate-200 bg-slate-50"}`}>
              <div className="p-3">
                <div className={`text-lg font-extrabold font-mono ${metrics.costPer1MOutputTokens > 0 && metrics.costPer1MOutputTokens < 2 ? "text-emerald-400" : "text-amber-400"}`}>
                  {metrics.costPer1MOutputTokens > 0 ? `$${metrics.costPer1MOutputTokens.toFixed(2)}` : "Idle"}
                </div>
                <div className="text-[11px] text-slate-400">$/1M output</div>
              </div>
              <div className="p-3">
                <div className="text-lg font-extrabold font-mono text-sky-400">
                  {metrics.aggregateTokPerSec}
                </div>
                <div className="text-[11px] text-slate-400">Aggregate tok/s</div>
              </div>
              <div className="p-3">
                <div className={`text-lg font-extrabold font-mono ${metrics.kvUtilizationPct >= 92 ? "text-rose-400" : metrics.kvWastedGiB > 0 ? "text-amber-400" : dark ? "text-white" : "text-slate-900"}`}>
                  {metrics.kvUtilizationPct}%
                </div>
                <div className="text-[11px] text-slate-400">
                  KV VRAM {metrics.kvWastedGiB > 0 ? `(${metrics.kvWastedGiB}G waste)` : ""}
                </div>
              </div>
              <div className="p-3">
                <div className={`text-lg font-extrabold font-mono ${metrics.preemptionCount > 0 || recentPreempt ? "text-rose-400" : "text-emerald-400"}`}>
                  {metrics.preemptionCount}
                </div>
                <div className="text-[11px] text-slate-400">Preemptions</div>
              </div>
              <div className="p-3">
                <div className={`text-lg font-extrabold font-mono ${dark ? "text-white" : "text-slate-900"}`}>
                  {sim.running.length}/{config.maxBatchSize}
                  {sim.queue.length > 0 && <span className="text-xs text-amber-400 ml-1">+{sim.queue.length}q</span>}
                </div>
                <div className="text-[11px] text-slate-400">Batch / queue</div>
              </div>
            </div>
          </div>

          {/* 60-Tick Multi-Series Telemetry Chart */}
          <TelemetryChart
            primarySeries={sim.throughputHistory}
            primaryLabel="Aggregate tok/s"
            primaryColor="#38bdf8"
            secondarySeries={sim.costHistory}
            secondaryLabel="$/1M output tokens"
            secondaryColor="#f59e0b"
            barsSeries={sim.preemptTickHistory}
            barsLabel="Preemptions"
            dark={dark}
          />

          {/* "What just happened" Live Event Feed */}
          <EventLog events={sim.events} dark={dark} />
        </div>

        {/* RIGHT 4 COLS: Unified Control Panel + Try This */}
        <div className="lg:col-span-4 space-y-4">
          <div className={`rounded-xl border p-4 space-y-4 text-xs ${dark ? "bg-[#0d1526] border-slate-800" : "bg-white border-slate-200"}`}>
            {/* Traffic slider */}
            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className={dark ? "text-slate-300" : "text-slate-700"}>Traffic</span>
                <span className="font-mono text-sky-400 font-semibold">{config.arrivalRateRps.toFixed(1)} req/s</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={8}
                step={0.5}
                value={config.arrivalRateRps}
                onChange={(e) => applyConfig({ ...config, arrivalRateRps: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            {/* Prompt Length slider */}
            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className={dark ? "text-slate-300" : "text-slate-700"}>Avg prompt length</span>
                <span className="font-mono text-sky-400 font-semibold">{config.avgPromptTokens.toLocaleString()} tok</span>
              </div>
              <input
                type="range"
                min={512}
                max={16384}
                step={512}
                value={config.avgPromptTokens}
                onChange={(e) => applyConfig({ ...config, avgPromptTokens: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            {/* Max Batch Size */}
            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className={dark ? "text-slate-300" : "text-slate-700"}>Max batch size</span>
                <span className="font-mono text-sky-400 font-semibold">{config.maxBatchSize} streams</span>
              </div>
              <input
                type="range"
                min={2}
                max={32}
                step={2}
                value={config.maxBatchSize}
                onChange={(e) => applyConfig({ ...config, maxBatchSize: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            {/* Model & GPU */}
            <div className="grid grid-cols-1 gap-2.5 pt-1">
              <label className="block">
                <span className={`block mb-1 font-medium ${dark ? "text-slate-300" : "text-slate-700"}`}>Model</span>
                <select
                  value={config.modelId}
                  onChange={(e) => applyConfig({ ...config, modelId: e.target.value })}
                  className={`w-full rounded-lg border px-2.5 py-1.5 font-mono text-xs ${
                    dark ? "bg-slate-900 border-slate-700 text-slate-100" : "bg-slate-50 border-slate-300 text-slate-900"
                  }`}
                >
                  {POPULAR_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>{m.shortName} ({m.parametersB}B)</option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className={`block mb-1 font-medium ${dark ? "text-slate-300" : "text-slate-700"}`}>GPU</span>
                  <select
                    value={config.gpuId}
                    onChange={(e) => applyConfig({ ...config, gpuId: e.target.value })}
                    className={`w-full rounded-lg border px-2 py-1.5 font-mono text-xs ${
                      dark ? "bg-slate-900 border-slate-700 text-slate-100" : "bg-slate-50 border-slate-300 text-slate-900"
                    }`}
                  >
                    {GPUS.map((g) => (
                      <option key={g.id} value={g.id}>{g.shortName}</option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className={`block mb-1 font-medium ${dark ? "text-slate-300" : "text-slate-700"}`}>Precision</span>
                  <select
                    value={config.precision}
                    onChange={(e) => applyConfig({ ...config, precision: e.target.value as PrecisionFormat })}
                    className={`w-full rounded-lg border px-2 py-1.5 font-mono text-xs ${
                      dark ? "bg-slate-900 border-slate-700 text-slate-100" : "bg-slate-50 border-slate-300 text-slate-900"
                    }`}
                  >
                    <option value="awq-4bit">AWQ 4-bit</option>
                    <option value="fp8">FP8</option>
                    <option value="fp16">FP16</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Scheduler segmented toggle */}
            <div>
              <span className={`block mb-1.5 font-medium ${dark ? "text-slate-300" : "text-slate-700"}`}>Batching scheduler</span>
              <div className={`grid grid-cols-2 rounded-lg p-0.5 border ${dark ? "bg-slate-900 border-slate-700" : "bg-slate-100 border-slate-200"}`}>
                {(["continuous", "static"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      applyConfig(
                        { ...config, batchingMode: mode },
                        0,
                        mode === "static"
                          ? "Switched to Static Batching — fast requests now hold KV blocks until stragglers finish"
                          : "Switched to Continuous Batching — KV blocks free immediately on EOS"
                      )
                    }
                    className={`py-1.5 rounded-md font-semibold cursor-pointer transition-colors ${
                      config.batchingMode === mode ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {mode === "continuous" ? "Continuous" : "Static"}
                  </button>
                ))}
              </div>
            </div>

            {/* KV Quant & Tensor Parallel */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className={`block mb-1 font-medium ${dark ? "text-slate-300" : "text-slate-700"}`}>KV cache dtype</span>
                <div className={`grid grid-cols-2 rounded-lg p-0.5 border ${dark ? "bg-slate-900 border-slate-700" : "bg-slate-100 border-slate-200"}`}>
                  {(["fp8", "fp16"] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() =>
                        applyConfig(
                          { ...config, kvQuant: q },
                          0,
                          `Switched KV cache dtype to ${q.toUpperCase()} (${q === "fp8" ? "2× KV capacity" : "half KV capacity"})`
                        )
                      }
                      className={`py-1 rounded font-mono font-semibold cursor-pointer ${
                        config.kvQuant === q ? "bg-blue-600 text-white" : "text-slate-400"
                      }`}
                    >
                      {q.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className={`block mb-1 font-medium ${dark ? "text-slate-300" : "text-slate-700"}`}>GPUs (TP)</span>
                <div className={`grid grid-cols-4 rounded-lg p-0.5 border ${dark ? "bg-slate-900 border-slate-700" : "bg-slate-100 border-slate-200"}`}>
                  {[1, 2, 4, 8].map((tp) => (
                    <button
                      key={tp}
                      type="button"
                      onClick={() => applyConfig({ ...config, tensorParallel: tp })}
                      className={`py-1 rounded font-mono font-semibold cursor-pointer ${
                        config.tensorParallel === tp ? "bg-blue-600 text-white" : "text-slate-400"
                      }`}
                    >
                      {tp}×
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Action / Chaos Buttons */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/70">
              <button
                type="button"
                onClick={() => {
                  setSim((prev) => stepKvSim(injectTrafficSpike(prev, 12), 0.1));
                  setSpikeFlash(true);
                  window.setTimeout(() => setSpikeFlash(false), 600);
                }}
                className={`col-span-2 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  spikeFlash ? "bg-rose-500 text-white scale-95" : "bg-blue-600 hover:bg-blue-500 text-white"
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                {spikeFlash ? "Spiked +12!" : "Traffic spike +12"}
              </button>
              <button
                type="button"
                onClick={() => setSim(createKvSimState(config, 42))}
                className={`inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  dark ? "bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-200" : "bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800"
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
          </div>

          {/* "Try this" Guided Experiments Card */}
          <div className={`rounded-xl border p-4 space-y-2.5 text-xs ${dark ? "bg-[#0d1526] border-slate-800 text-slate-300" : "bg-white border-slate-200 text-slate-700"}`}>
            <h3 className={`font-bold text-xs ${dark ? "text-white" : "text-slate-900"}`}>Try this</h3>
            <ul className="space-y-2 list-disc pl-4 leading-relaxed">
              <li>
                Switch to <strong className={dark ? "text-white" : "text-slate-900"}>Static</strong> batching — watch
                the 3D GPU towers turn amber as finished requests hold KV blocks, pushing{" "}
                <strong className="text-amber-400">$/1M output</strong> upward.
              </li>
              <li>
                Click <strong className={dark ? "text-white" : "text-slate-900"}>KV Eviction Storm</strong>, then hit{" "}
                <strong className={dark ? "text-white" : "text-slate-900"}>Traffic spike +12</strong> — watch red
                preemption bars appear in the 60-tick chart and event log.
              </li>
              <li>
                Flip <strong className={dark ? "text-white" : "text-slate-900"}>KV cache dtype</strong> from FP16 to{" "}
                <strong className="text-sky-400">FP8</strong> mid-storm to instantly double KV headroom and stop evictions.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
