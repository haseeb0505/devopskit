"use client";

import { useEffect, useState } from "react";
import { Play, Pause, RotateCcw, Moon, Sun, Flame, Zap, DollarSign, Server, Snowflake } from "lucide-react";
import {
  createServerlessSimState,
  stepServerlessSim,
  triggerServerlessBurst,
  getServerlessSummary,
  type ServerlessSimConfig,
  type ServerlessSimState,
} from "@/lib/simulators/serverlessConcurrency";

const PRESETS: { label: string; config: ServerlessSimConfig }[] = [
  {
    label: "High-Concurrency Web API",
    config: { incomingRps: 45, avgDurationMs: 250, memoryMB: 512, cloudRunConcurrency: 25, lambdaArch: "x86" },
  },
  {
    label: "Slow DB-Bound SaaS",
    config: { incomingRps: 30, avgDurationMs: 800, memoryMB: 1024, cloudRunConcurrency: 40, lambdaArch: "arm" },
  },
  {
    label: "Low-Traffic Event Worker",
    config: { incomingRps: 2, avgDurationMs: 180, memoryMB: 256, cloudRunConcurrency: 1, lambdaArch: "arm" },
  },
];

export default function ServerlessConcurrencySimulator() {
  const [config, setConfig] = useState<ServerlessSimConfig>(PRESETS[0].config);
  const [sim, setSim] = useState<ServerlessSimState>(() => createServerlessSimState(PRESETS[0].config));
  const [running, setRunning] = useState(true);
  const [darkCanvas, setDarkCanvas] = useState(true);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSim((prev) => stepServerlessSim(prev, 0.12));
    }, 120);
    return () => window.clearInterval(id);
  }, [running]);

  const updateConfig = (next: ServerlessSimConfig, reset = false) => {
    setConfig(next);
    if (reset) setSim(createServerlessSimState(next));
    else setSim((prev) => ({ ...prev, config: next }));
  };

  const s = getServerlessSummary(sim);

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-slate-900 text-slate-100 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {running ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            onClick={() => setSim((prev) => stepServerlessSim(triggerServerlessBurst(prev, 70), 0.12))}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
          >
            <Flame className="h-3.5 w-3.5" /> +70 Req/s Spike
          </button>
          <button
            type="button"
            onClick={() => setSim(createServerlessSimState(config))}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={() => setDarkCanvas((d) => !d)}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200"
          >
            {darkCanvas ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-blue-300" />}
            <span>{darkCanvas ? "Light" : "Dark"}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono text-slate-400 uppercase">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => updateConfig(p.config, true)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Cost Telemetry Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-amber-200 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-amber-700">
            <span>AWS Lambda ({config.lambdaArch})</span>
            <Server className="h-3.5 w-3.5 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
            ${s.lambdaMonthlyUSD.toLocaleString()}<span className="text-xs font-normal text-slate-500">/mo</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {s.lambdaActiveEnvs} active 1:1 envs • {s.effectiveRps} req/s
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-blue-200 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-blue-700">
            <span>Google Cloud Run</span>
            <Zap className="h-3.5 w-3.5 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-blue-700 mt-1">
            ${s.cloudRunMonthlyUSD.toLocaleString()}<span className="text-xs font-normal text-slate-500">/mo</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {s.cloudRunActiveContainers} containers (max {config.cloudRunConcurrency} conc/ea)
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-emerald-800">
            <span>Cheaper Platform</span>
            <DollarSign className="h-3.5 w-3.5 text-emerald-700" />
          </div>
          <div className="text-xl font-extrabold text-emerald-800 mt-1 truncate">{s.cheaper}</div>
          <div className="text-[11px] text-emerald-700 font-mono font-semibold mt-0.5">
            Saves ${s.monthlyDiffUSD.toLocaleString()}/mo
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-slate-500">
            <span>Cold Starts Triggered</span>
            <Snowflake className="h-3.5 w-3.5 text-cyan-500" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
            <span className="text-amber-600">{s.lambdaColdStarts}</span>
            <span className="text-xs font-normal text-slate-400"> Lambda vs </span>
            <span className="text-blue-600">{s.cloudRunColdStarts}</span>
            <span className="text-xs font-normal text-slate-400"> CR</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">In-flight: {s.inFlightCount} requests</div>
        </div>
      </div>

      {/* Side-by-side Dark/Light Execution Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AWS Lambda 1:1 Sandbox Grid */}
        <div
          className={`rounded-2xl border p-5 space-y-4 transition-colors ${
            darkCanvas ? "bg-[#0b1120] border-slate-800 text-slate-100 shadow-lg" : "bg-white border-slate-200 text-slate-900"
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className={`text-base font-bold ${darkCanvas ? "text-white" : "text-slate-900"}`}>
                AWS Lambda — 1 Request per Execution Env
              </h2>
              <p className={`text-xs ${darkCanvas ? "text-slate-400" : "text-slate-500"}`}>
                Each concurrent request spawns &amp; bills a dedicated {config.memoryMB} MB microVM
              </p>
            </div>
            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 font-mono text-xs font-bold">
              {s.lambdaActiveEnvs} envs
            </span>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 min-h-[160px] content-start">
            {sim.inFlight.slice(0, 48).map((req) => (
              <div
                key={req.id}
                title={req.wasColdStart ? `Req #${req.id} (Cold Start +280ms)` : `Req #${req.id} (Warm)`}
                className={`h-8 rounded-md flex items-center justify-center font-mono text-[10px] font-bold border transition-all ${
                  req.wasColdStart
                    ? "bg-rose-500/30 border-rose-400 text-rose-200"
                    : "bg-amber-500/25 border-amber-400/60 text-amber-200"
                }`}
              >
                {req.wasColdStart ? "❄" : "λ"}
              </div>
            ))}
            {sim.inFlight.length > 48 && (
              <div className="col-span-full text-center text-[11px] font-mono text-amber-400 pt-1">
                +{sim.inFlight.length - 48} more concurrent Lambda environments...
              </div>
            )}
          </div>
        </div>

        {/* Google Cloud Run Multi-Concurrency Containers */}
        <div
          className={`rounded-2xl border p-5 space-y-4 transition-colors ${
            darkCanvas ? "bg-[#0b1120] border-slate-800 text-slate-100 shadow-lg" : "bg-white border-slate-200 text-slate-900"
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className={`text-base font-bold ${darkCanvas ? "text-white" : "text-slate-900"}`}>
                Google Cloud Run — Multi-Request Containers
              </h2>
              <p className={`text-xs ${darkCanvas ? "text-slate-400" : "text-slate-500"}`}>
                Up to {config.cloudRunConcurrency} concurrent requests multiplexed per container
              </p>
            </div>
            <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono text-xs font-bold">
              {s.cloudRunActiveContainers} containers
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-h-[160px] content-start">
            {Array.from({ length: Math.min(6, Math.max(1, s.cloudRunActiveContainers)) }).map((_, idx) => {
              const start = idx * config.cloudRunConcurrency;
              const slice = sim.inFlight.slice(start, start + config.cloudRunConcurrency);
              const fillPct = Math.min(100, Math.round((slice.length / config.cloudRunConcurrency) * 100));
              return (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border space-y-2 ${
                    darkCanvas ? "bg-slate-900/90 border-blue-500/40" : "bg-blue-50/50 border-blue-200"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className={darkCanvas ? "text-blue-300 font-bold" : "text-blue-800 font-bold"}>
                      Container #{idx + 1}
                    </span>
                    <span className={darkCanvas ? "text-slate-400" : "text-slate-600"}>
                      {slice.length}/{config.cloudRunConcurrency} reqs
                    </span>
                  </div>
                  <div className={`h-2 rounded-full overflow-hidden ${darkCanvas ? "bg-slate-800" : "bg-blue-100"}`}>
                    <div className="h-full bg-blue-500 transition-all" style={{ width: `${fillPct}%` }} />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {slice.slice(0, 20).map((r) => (
                      <span key={r.id} className="h-2 w-2 rounded-full bg-cyan-400 inline-block" />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sliders */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-4 gap-5 text-xs">
        <div>
          <div className="flex justify-between font-semibold text-slate-800 mb-1">
            <span>Steady Traffic</span>
            <span className="font-mono text-blue-700">{config.incomingRps} req/s</span>
          </div>
          <input
            type="range"
            min={1}
            max={120}
            step={1}
            value={config.incomingRps}
            onChange={(e) => updateConfig({ ...config, incomingRps: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </div>
        <div>
          <div className="flex justify-between font-semibold text-slate-800 mb-1">
            <span>Avg Latency</span>
            <span className="font-mono text-blue-700">{config.avgDurationMs} ms</span>
          </div>
          <input
            type="range"
            min={50}
            max={1500}
            step={50}
            value={config.avgDurationMs}
            onChange={(e) => updateConfig({ ...config, avgDurationMs: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </div>
        <div>
          <div className="flex justify-between font-semibold text-slate-800 mb-1">
            <span>Cloud Run Concurrency</span>
            <span className="font-mono text-blue-700">{config.cloudRunConcurrency} req/cont</span>
          </div>
          <input
            type="range"
            min={1}
            max={80}
            step={1}
            value={config.cloudRunConcurrency}
            onChange={(e) => updateConfig({ ...config, cloudRunConcurrency: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </div>
        <div>
          <span className="font-semibold text-slate-800 block mb-1.5">Lambda Architecture</span>
          <div className="grid grid-cols-2 gap-1.5">
            {(["x86", "arm"] as const).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => updateConfig({ ...config, lambdaArch: a })}
                className={`py-1.5 rounded-lg border font-mono font-semibold ${
                  config.lambdaArch === a ? "border-amber-500 bg-amber-50 text-amber-800" : "border-slate-200 text-slate-600"
                }`}
              >
                {a === "arm" ? "Arm64 (-20%)" : "x86_64"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Guided Experiments */}
      <div className="p-4 rounded-xl bg-slate-900 text-slate-200 border border-slate-800 text-xs space-y-2">
        <div className="flex items-center gap-2 font-bold text-cyan-300 uppercase tracking-wider text-[11px] font-mono">
          <Zap className="h-3.5 w-3.5" />
          <span>Try these 3 experiments</span>
        </div>
        <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 text-slate-300">
          <li>
            <strong className="text-white">1. Trigger a cold-start storm:</strong> Hit <em>+70 Req/s Spike</em> — watch
            dozens of rose ❄ Lambda cold starts flash while Cloud Run absorbs the burst on 1–2 containers.
          </li>
          <li>
            <strong className="text-white">2. Set Cloud Run Concurrency = 1:</strong> Drag concurrency down to 1 to
            simulate CPU-bound work — watch Lambda (especially Arm64) overtake Cloud Run on price.
          </li>
          <li>
            <strong className="text-white">3. Raise Latency to 1,000 ms:</strong> Simulate slow LLM/DB API calls —
            Lambda pays 4× more for idle I/O wait while Cloud Run multiplexes waiting requests for pennies.
          </li>
        </ul>
      </div>
    </div>
  );
}
