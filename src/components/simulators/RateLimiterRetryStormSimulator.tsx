"use client";

import { useEffect, useState } from "react";
import { Play, Pause, RotateCcw, Moon, Sun, Flame, Zap, AlertTriangle, DollarSign, Shield, Activity } from "lucide-react";
import {
  createRateLimitSimState,
  stepRateLimitSim,
  triggerRateLimitSpike,
  getRateLimitMetrics,
  type RateLimitSimConfig,
  type RateLimitSimState,
  type RetryPolicy,
} from "@/lib/simulators/rateLimiterRetryStorm";

const PRESETS: { label: string; config: RateLimitSimConfig; spike?: number }[] = [
  {
    label: "Retry Storm Meltdown",
    config: {
      algorithm: "token-bucket",
      retryPolicy: "immediate-storm",
      incomingRps: 38,
      limitRps: 30,
      burstCapacity: 25,
      apiGatewayCostPer1M: 3.5,
    },
    spike: 35,
  },
  {
    label: "Exponential Backoff + Jitter",
    config: {
      algorithm: "token-bucket",
      retryPolicy: "exponential-jitter",
      incomingRps: 38,
      limitRps: 30,
      burstCapacity: 25,
      apiGatewayCostPer1M: 3.5,
    },
    spike: 35,
  },
  {
    label: "Healthy Token Bucket",
    config: {
      algorithm: "token-bucket",
      retryPolicy: "exponential-jitter",
      incomingRps: 22,
      limitRps: 35,
      burstCapacity: 40,
      apiGatewayCostPer1M: 3.5,
    },
  },
];

export default function RateLimiterRetryStormSimulator() {
  const [config, setConfig] = useState<RateLimitSimConfig>(PRESETS[0].config);
  const [sim, setSim] = useState<RateLimitSimState>(() => {
    let s = createRateLimitSimState(PRESETS[0].config, 77);
    s = triggerRateLimitSpike(s, 30);
    for (let i = 0; i < 6; i++) s = stepRateLimitSim(s, 0.15);
    return s;
  });
  const [running, setRunning] = useState(true);
  const [darkCanvas, setDarkCanvas] = useState(true);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSim((prev) => stepRateLimitSim(prev, 0.15));
    }, 150);
    return () => window.clearInterval(id);
  }, [running]);

  const updateConfig = (next: RateLimitSimConfig, reset = false, spike = 0) => {
    setConfig(next);
    if (reset || spike > 0) {
      let s = createRateLimitSimState(next, 77);
      if (spike > 0) s = triggerRateLimitSpike(s, spike);
      for (let i = 0; i < 4; i++) s = stepRateLimitSim(s, 0.15);
      setSim(s);
    } else {
      setSim((prev) => ({ ...prev, config: next }));
    }
  };

  const m = getRateLimitMetrics(sim);
  const maxRps = Math.max(config.limitRps * 1.5, ...sim.effectiveRpsHistory, 50);
  const sparkPoints = sim.effectiveRpsHistory
    .map((v, i) => {
      const x = (i / Math.max(1, sim.effectiveRpsHistory.length - 1)) * 220;
      const y = 44 - (v / maxRps) * 38;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const limitLineY = 44 - (config.limitRps / maxRps) * 38;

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
            onClick={() => setSim((prev) => stepRateLimitSim(triggerRateLimitSpike(prev, 60), 0.15))}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold cursor-pointer"
          >
            <Flame className="h-3.5 w-3.5" /> Trigger Traffic Spike (+60 RPS)
          </button>
          <button
            type="button"
            onClick={() => setSim(createRateLimitSimState(config, 77))}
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
              onClick={() => updateConfig(p.config, true, p.spike ?? 0)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Cost + Storm Telemetry Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          className={`p-4 rounded-2xl border shadow-xs ${
            m.amplificationFactor >= 1.5 ? "bg-rose-50 border-rose-300" : "bg-white border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-slate-500">
            <span>Effective Load (Amplification)</span>
            <Activity className={`h-3.5 w-3.5 ${m.amplificationFactor >= 1.5 ? "text-rose-600" : "text-blue-600"}`} />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
            {m.effectiveRps} <span className="text-xs font-normal text-slate-500">req/s</span>{" "}
            <span className={`text-sm ${m.amplificationFactor >= 1.5 ? "text-rose-600" : "text-emerald-600"}`}>
              ({m.amplificationFactor}×)
            </span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Base: {m.baseRps} req/s • Limit: {config.limitRps} req/s
          </div>
        </div>

        <div
          className={`p-4 rounded-2xl border shadow-xs ${
            m.wastedMonthlyUSD > 20 ? "bg-rose-50 border-rose-200" : "bg-emerald-50 border-emerald-200"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-slate-600">
            <span>Wasted 429 API GW Spend</span>
            <DollarSign className={`h-3.5 w-3.5 ${m.wastedMonthlyUSD > 20 ? "text-rose-600" : "text-emerald-600"}`} />
          </div>
          <div
            className={`text-2xl font-extrabold font-mono mt-1 ${
              m.wastedMonthlyUSD > 20 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            ${m.wastedMonthlyUSD.toLocaleString()}<span className="text-xs font-normal">/mo</span>
          </div>
          <div className="text-[11px] text-slate-600 mt-0.5">
            Total API GW: ${m.totalMonthlyApiGwUSD.toLocaleString()}/mo (@ ${config.apiGatewayCostPer1M}/1M)
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-slate-500">
            <span>Accept Rate</span>
            <Shield className="h-3.5 w-3.5 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">{m.acceptRatePct}%</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            200 OK: {sim.acceptedCount} • 429: {sim.rejectedCount}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-slate-500">
            <span>Pending Retry Queue</span>
            <AlertTriangle className={`h-3.5 w-3.5 ${m.queuedRetries > 15 ? "text-amber-500" : "text-slate-400"}`} />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">{m.queuedRetries}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Total retries fired: {sim.retryAttemptCount}
          </div>
        </div>
      </div>

      {/* Main Dark/Light Stage: Token Bucket + Live Request Stream + Load Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Bucket Gauge & Load Sparkline */}
        <div
          className={`lg:col-span-5 rounded-2xl border p-5 space-y-5 transition-colors ${
            darkCanvas ? "bg-[#0b1120] border-slate-800 text-slate-100 shadow-lg" : "bg-white border-slate-200 text-slate-900"
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className={`text-base font-bold ${darkCanvas ? "text-white" : "text-slate-900"}`}>
              {config.algorithm === "token-bucket" ? "Token Bucket Capacity" : "1-Second Sliding Window"}
            </h2>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-bold">
              {m.bucketFillPct}% free
            </span>
          </div>

          {/* Visual Bucket Tank */}
          <div className="flex items-center gap-5">
            <div
              className={`w-24 h-36 rounded-2xl border-2 relative overflow-hidden shrink-0 ${
                darkCanvas ? "border-slate-700 bg-slate-900" : "border-slate-300 bg-slate-100"
              }`}
            >
              <div
                className={`absolute bottom-0 inset-x-0 transition-all duration-150 ${
                  m.bucketFillPct < 15 ? "bg-rose-500/80" : m.bucketFillPct < 45 ? "bg-amber-500/80" : "bg-emerald-500/80"
                }`}
                style={{ height: `${m.bucketFillPct}%` }}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center font-mono text-xs font-bold text-white drop-shadow">
                <span>{m.tokensRemaining}</span>
                <span className="text-[10px] opacity-80">/ {config.burstCapacity}</span>
              </div>
            </div>

            <div className="flex-1 space-y-2">
              <div className={`text-xs font-semibold ${darkCanvas ? "text-slate-300" : "text-slate-700"}`}>
                Effective RPS vs Limit ({config.limitRps} req/s)
              </div>
              <svg viewBox="0 0 220 48" className="w-full h-14 overflow-visible">
                <line
                  x1="0"
                  y1={limitLineY}
                  x2="220"
                  y2={limitLineY}
                  stroke="#10b981"
                  strokeWidth="1"
                  strokeDasharray="4 3"
                />
                {sim.effectiveRpsHistory.length > 2 && (
                  <polyline
                    fill="none"
                    stroke={m.amplificationFactor >= 1.5 ? "#f43f5e" : "#38bdf8"}
                    strokeWidth="2.5"
                    points={sparkPoints}
                  />
                )}
              </svg>
              <div className="text-[11px] font-mono text-slate-400">
                Green dashed line = {config.limitRps} req/s limit
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live Request Stream */}
        <div
          className={`lg:col-span-7 rounded-2xl border p-5 space-y-4 transition-colors ${
            darkCanvas ? "bg-[#0b1120] border-slate-800 text-slate-100 shadow-lg" : "bg-white border-slate-200 text-slate-900"
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className={`text-base font-bold ${darkCanvas ? "text-white" : "text-slate-900"}`}>
              Live API Request Stream (Last 48)
            </h2>
            <span className="font-mono text-[11px] text-slate-400">
              Policy: <strong className={darkCanvas ? "text-cyan-300" : "text-blue-700"}>{config.retryPolicy}</strong>
            </span>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 min-h-[140px] content-start">
            {sim.recentEvents.map((ev) => {
              const style =
                ev.status === "ok"
                  ? "bg-emerald-500/25 border-emerald-400/60 text-emerald-300"
                  : ev.status === "retry-ok"
                    ? "bg-cyan-500/25 border-cyan-400/60 text-cyan-200"
                    : ev.status === "retry-rejected"
                      ? "bg-orange-500/30 border-orange-400 text-orange-200"
                      : "bg-rose-500/30 border-rose-400 text-rose-200";
              const label =
                ev.status === "ok"
                  ? "200"
                  : ev.status === "retry-ok"
                    ? "R-200"
                    : ev.status === "retry-rejected"
                      ? "R-429"
                      : "429";
              return (
                <div
                  key={ev.id}
                  className={`h-7 rounded border flex items-center justify-center font-mono text-[10px] font-bold ${style}`}
                >
                  {label}
                </div>
              );
            })}
          </div>

          <div className={`flex flex-wrap gap-4 text-[11px] ${darkCanvas ? "text-slate-300" : "text-slate-600"}`}>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-emerald-500 inline-block" /> 200 OK</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-cyan-400 inline-block" /> Retry Succeeded</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-rose-500 inline-block" /> 429 Throttled</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-orange-500 inline-block" /> Retry-Storm 429 Loop</span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-4 gap-5 text-xs">
        <div>
          <span className="font-semibold text-slate-800 block mb-1.5">Client Retry Strategy</span>
          <div className="grid grid-cols-1 gap-1.5">
            {(
              [
                { id: "immediate-storm", label: "Immediate Retry (Storm!)" },
                { id: "exponential-jitter", label: "Exponential + Jitter" },
                { id: "none", label: "No Retries" },
              ] as { id: RetryPolicy; label: string }[]
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => updateConfig({ ...config, retryPolicy: p.id })}
                className={`py-1.5 px-2.5 text-left rounded-lg border font-semibold ${
                  config.retryPolicy === p.id
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between font-semibold text-slate-800 mb-1">
              <span>Incoming Traffic</span>
              <span className="font-mono text-blue-700">{config.incomingRps} req/s</span>
            </div>
            <input
              type="range"
              min={5}
              max={100}
              step={1}
              value={config.incomingRps}
              onChange={(e) => updateConfig({ ...config, incomingRps: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </div>
          <div>
            <span className="font-semibold text-slate-800 block mb-1">Limiter Algorithm</span>
            <div className="grid grid-cols-2 gap-1.5">
              {(["token-bucket", "sliding-window"] as const).map((alg) => (
                <button
                  key={alg}
                  type="button"
                  onClick={() => updateConfig({ ...config, algorithm: alg })}
                  className={`py-1.5 rounded-lg border font-semibold ${
                    config.algorithm === alg
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  {alg === "token-bucket" ? "Token Bucket" : "Sliding Win"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="flex justify-between font-semibold text-slate-800 mb-1">
            <span>Rate Limit</span>
            <span className="font-mono text-blue-700">{config.limitRps} req/s</span>
          </div>
          <input
            type="range"
            min={10}
            max={100}
            step={5}
            value={config.limitRps}
            onChange={(e) => updateConfig({ ...config, limitRps: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </div>

        <div>
          <div className="flex justify-between font-semibold text-slate-800 mb-1">
            <span>Burst Capacity</span>
            <span className="font-mono text-blue-700">{config.burstCapacity} tokens</span>
          </div>
          <input
            type="range"
            min={5}
            max={120}
            step={5}
            value={config.burstCapacity}
            onChange={(e) => updateConfig({ ...config, burstCapacity: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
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
            <strong className="text-white">1. Watch a retry storm amplify:</strong> Keep{" "}
            <em>Immediate Retry (Storm!)</em> selected and hit <em>Trigger Traffic Spike</em> — watch orange{" "}
            <code>R-429</code> loops push effective load 2–4× above base traffic.
          </li>
          <li>
            <strong className="text-white">2. Kill the storm with jitter:</strong> Switch Retry Strategy to{" "}
            <em>Exponential + Jitter</em> — watch the orange retry loop vanish and wasted 429 API Gateway spend drop.
          </li>
          <li>
            <strong className="text-white">3. Absorb bursts with Token Bucket:</strong> Increase{" "}
            <em>Burst Capacity</em> to 100 and trigger a spike — tokens absorb the burst with zero 429s.
          </li>
        </ul>
      </div>
    </div>
  );
}
