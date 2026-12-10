"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, StepForward, Moon, Sun, Flame, Box, Layers } from "lucide-react";
import {
  createRateLimitSimState,
  stepRateLimitSim,
  triggerRateLimitSpike,
  getRateLimitMetrics,
  type RateLimitSimConfig,
  type RateLimitSimState,
  type RetryPolicy,
} from "@/lib/simulators/rateLimiterRetryStorm";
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
    label: "Exponential + Jitter",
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
    label: "Healthy Bucket",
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
    for (let i = 0; i < 8; i++) s = stepRateLimitSim(s, 0.15);
    return s;
  });
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [dark, setDark] = useState(true);
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [spikeFlash, setSpikeFlash] = useState(false);

  const camRef = useRef({ yaw: 0.62, pitch: 0.56, dragging: false, lastX: 0, lastY: 0 });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef(sim);
  const viewModeRef = useRef(viewMode);
  const darkRef = useRef(dark);
  const runningRef = useRef(running);
  const speedRef = useRef(speed);
  simRef.current = sim;
  viewModeRef.current = viewMode;
  darkRef.current = dark;
  runningRef.current = running;
  speedRef.current = speed;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSim((prev) => stepRateLimitSim(prev, 0.15 * speed));
    }, 150);
    return () => window.clearInterval(id);
  }, [running, speed]);

  // 60fps 3D/2D Rate Limiter & Retry Storm Canvas
  useEffect(() => {
    let rafId = 0;
    let lastMs = performance.now();
    let animTime = 0;

    const render = (nowMs: number) => {
      const dt = Math.min(0.1, Math.max(0, (nowMs - lastMs) * 0.001));
      lastMs = nowMs;
      if (runningRef.current) animTime += dt * speedRef.current;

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

          const st = simRef.current;
          const met = getRateLimitMetrics(st);
          drawGridFloor(ctx, cam, 5, 1, isDark);

          const clientsPos = { x: -3.2, y: 0.12, z: 0 };
          const bucketPos = { x: 0, y: 0.12, z: 0 };
          const backendPos = { x: 3.1, y: 0.12, z: -0.4 };
          const retryPos = { x: -1.4, y: 0.12, z: 2.3 };

          // Links
          drawLink3D(ctx, cam, clientsPos, bucketPos, "rgba(56,189,248,0.45)", 2);
          drawLink3D(ctx, cam, bucketPos, backendPos, "rgba(16,185,129,0.5)", 2);
          if (met.queuedRetries > 0 || met.rejectedPerSec > 0) {
            drawLink3D(ctx, cam, bucketPos, retryPos, "rgba(244,63,94,0.55)", 1.8);
            drawLink3D(ctx, cam, retryPos, clientsPos, "rgba(249,115,22,0.55)", 1.8);
          }

          // Clients tower
          drawPrism(ctx, cam, clientsPos.x, clientsPos.z, 1.0, 1.0, 0.85, {
            top: "#94a3b8",
            left: "#475569",
            right: "#64748b",
          });

          // Center 3D Token Bucket / Sliding Window Tank
          const tankMaxH = 2.4;
          const fillH = Math.max(0.15, tankMaxH * (met.bucketFillPct / 100));
          const tankColors =
            met.bucketFillPct < 15
              ? { top: "#fb7185", left: "#be123c", right: "#e11d48", glow: "rgba(244,63,94,0.65)" }
              : met.bucketFillPct < 45
                ? { top: "#fbbf24", left: "#b45309", right: "#d97706", glow: "rgba(245,158,11,0.5)" }
                : { top: "#34d399", left: "#047857", right: "#059669", glow: "rgba(16,185,129,0.5)" };

          // Translucent outer shell + live inner token fill
          drawPrism(ctx, cam, bucketPos.x, bucketPos.z, 1.25, 1.25, fillH, {
            ...tankColors,
            stroke: "rgba(255,255,255,0.22)",
          });

          // API Backend tower
          drawPrism(ctx, cam, backendPos.x, backendPos.z, 1.1, 1.1, 1.35, {
            top: "#38bdf8",
            left: "#0369a1",
            right: "#0284c7",
            glow: "rgba(56,189,248,0.45)",
          });

          // Retry Queue Node
          const retryH = Math.min(1.6, 0.25 + (met.queuedRetries / 120) * 1.4);
          drawPrism(ctx, cam, retryPos.x, retryPos.z, 0.9, 0.9, retryH, {
            top: met.queuedRetries > 10 ? "#fb923c" : "#334155",
            left: met.queuedRetries > 10 ? "#c2410c" : "#1e293b",
            right: met.queuedRetries > 10 ? "#ea580c" : "#0f172a",
            glow: met.queuedRetries > 10 ? "rgba(249,115,22,0.55)" : undefined,
          });

          // Incoming cyan orbs
          const inCount = Math.min(7, Math.max(2, Math.round(met.baseRps / 12)));
          for (let i = 0; i < inCount; i++) {
            const p = (animTime * 0.9 + i / inCount) % 1;
            drawGlowingOrb(
              ctx,
              cam,
              { x: clientsPos.x + (bucketPos.x - clientsPos.x) * p, y: 0.25 + Math.sin(p * Math.PI) * 0.22, z: 0 },
              3.6,
              "#38bdf8"
            );
          }

          // Accepted 200 OK emerald orbs
          const okCount = Math.min(6, Math.max(1, Math.round((met.acceptRatePct / 100) * 6)));
          for (let i = 0; i < okCount; i++) {
            const p = (animTime * 0.85 + i / okCount) % 1;
            drawGlowingOrb(
              ctx,
              cam,
              {
                x: bucketPos.x + (backendPos.x - bucketPos.x) * p,
                y: 0.25 + Math.sin(p * Math.PI) * 0.22,
                z: bucketPos.z + (backendPos.z - bucketPos.z) * p,
              },
              3.6,
              "#34d399"
            );
          }

          // Rejected 429 + Retry Storm orange/rose loopback orbs
          if (met.rejectedPerSec > 0 || met.queuedRetries > 0) {
            const stormCount = Math.min(8, Math.max(2, Math.round(met.amplificationFactor * 2.5)));
            for (let i = 0; i < stormCount; i++) {
              const p = (animTime * 1.1 + i / stormCount) % 1;
              const seg = p < 0.5 ? p * 2 : (p - 0.5) * 2;
              const a = p < 0.5 ? bucketPos : retryPos;
              const b = p < 0.5 ? retryPos : clientsPos;
              drawGlowingOrb(
                ctx,
                cam,
                {
                  x: a.x + (b.x - a.x) * seg,
                  y: 0.3 + Math.sin(seg * Math.PI) * 0.35,
                  z: a.z + (b.z - a.z) * seg,
                },
                3.8,
                p < 0.5 ? "#fb7185" : "#fb923c"
              );
            }
          }

          // Labels
          drawLabelPill(ctx, cam, { x: clientsPos.x, y: 1.15, z: clientsPos.z }, "Clients", `${met.baseRps} req/s base`, isDark);
          drawLabelPill(
            ctx,
            cam,
            { x: bucketPos.x, y: fillH + 0.35, z: bucketPos.z },
            st.config.algorithm === "token-bucket" ? "Token Bucket" : "Sliding Window",
            `${met.bucketFillPct}% free · ${st.config.limitRps}/s`,
            isDark
          );
          drawLabelPill(ctx, cam, { x: backendPos.x, y: 1.65, z: backendPos.z }, "API Backend", `${met.acceptRatePct}% 200 OK`, isDark);
          if (met.queuedRetries > 0 || st.config.retryPolicy !== "none") {
            drawLabelPill(
              ctx,
              cam,
              { x: retryPos.x, y: retryH + 0.35, z: retryPos.z },
              "Retry Loop",
              `${met.queuedRetries} queued (${met.amplificationFactor}×)`,
              isDark
            );
          }
        }
      }
      rafId = window.requestAnimationFrame(render);
    };
    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const updateConfig = (next: RateLimitSimConfig, reset = false, spike = 0, eventText?: string) => {
    setConfig(next);
    if (reset || spike > 0) {
      let s = createRateLimitSimState(next, 77);
      if (spike > 0) s = triggerRateLimitSpike(s, spike);
      for (let i = 0; i < 6; i++) s = stepRateLimitSim(s, 0.15);
      setSim(s);
    } else {
      setSim((prev) => {
        const events = eventText
          ? [{ id: prev.nextEventId, timeSec: prev.timeSec, kind: "info" as const, text: eventText }, ...prev.events].slice(0, 14)
          : prev.events;
        return { ...prev, config: next, events, nextEventId: prev.nextEventId + (eventText ? 1 : 0) };
      });
    }
  };

  const m = getRateLimitMetrics(sim);

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 space-y-5 transition-colors ${
        dark ? "bg-[#070d1a] border-slate-800 text-slate-100 shadow-xl" : "bg-slate-50 border-slate-200 text-slate-900"
      }`}
    >
      {/* Top Bar */}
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
              setSim((prev) => stepRateLimitSim(prev, 0.15));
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
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => updateConfig(p.config, true, p.spike ?? 0)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                dark ? "bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200" : "bg-white hover:bg-slate-100 border-slate-300 text-slate-700"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 12-Col Cockpit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className={`rounded-xl border overflow-hidden ${dark ? "bg-[#081020] border-slate-800" : "bg-white border-slate-200"}`}>
            <div className={`px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b ${dark ? "border-slate-800/80" : "border-slate-100"}`}>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400 font-medium">View</span>
                <div className={`inline-flex rounded-lg p-0.5 border ${dark ? "bg-slate-900 border-slate-700" : "bg-slate-100 border-slate-200"}`}>
                  {(["2d", "3d"] as const).map((mView) => (
                    <button
                      key={mView}
                      type="button"
                      onClick={() => setViewMode(mView)}
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold uppercase cursor-pointer ${
                        viewMode === mView ? "bg-cyan-500 text-slate-950" : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {mView === "3d" ? <Box className="h-3 w-3" /> : <Layers className="h-3 w-3" />}
                      {mView}
                    </button>
                  ))}
                </div>
              </div>
              <span className="text-[11px] text-slate-500 font-mono">
                {viewMode === "3d" ? "drag to turn · double-click to reset" : "top-down 2D view"} · t={sim.timeSec.toFixed(1)}s
              </span>
            </div>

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
                  camRef.current.yaw = 0.62;
                  camRef.current.pitch = 0.56;
                }}
              />
            </div>

            {/* Integrated 5-Column KPI Footer */}
            <div className={`grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x border-t ${dark ? "divide-slate-800 border-slate-800 bg-[#0b1324]" : "divide-slate-200 border-slate-200 bg-slate-50"}`}>
              <div className="p-3">
                <div className={`text-lg font-extrabold font-mono ${m.amplificationFactor >= 1.5 ? "text-rose-400" : "text-sky-400"}`}>
                  {m.effectiveRps}/s
                </div>
                <div className="text-[11px] text-slate-400">Effective RPS ({m.amplificationFactor}×)</div>
              </div>
              <div className="p-3">
                <div className={`text-lg font-extrabold font-mono ${m.wastedMonthlyUSD > 20 ? "text-rose-400" : "text-emerald-400"}`}>
                  ${m.wastedMonthlyUSD.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400">Wasted 429 $/mo</div>
              </div>
              <div className="p-3">
                <div className="text-lg font-extrabold font-mono text-emerald-400">
                  {m.acceptRatePct}%
                </div>
                <div className="text-[11px] text-slate-400">Accept rate (200 OK)</div>
              </div>
              <div className="p-3">
                <div className="text-lg font-extrabold font-mono text-amber-400">
                  {m.bucketFillPct}%
                </div>
                <div className="text-[11px] text-slate-400">Bucket free</div>
              </div>
              <div className="p-3">
                <div className={`text-lg font-extrabold font-mono ${m.queuedRetries > 10 ? "text-orange-400" : dark ? "text-white" : "text-slate-900"}`}>
                  {m.queuedRetries}
                </div>
                <div className="text-[11px] text-slate-400">Queued retries</div>
              </div>
            </div>
          </div>

          <TelemetryChart
            primarySeries={sim.effectiveRpsHistory}
            primaryLabel="Effective RPS (with retries)"
            primaryColor="#38bdf8"
            secondarySeries={sim.baseRpsHistory}
            secondaryLabel="Base incoming RPS"
            secondaryColor="#f59e0b"
            barsSeries={sim.rejectedTickHistory}
            barsLabel="Rejected 429s"
            dark={dark}
          />

          <EventLog events={sim.events} dark={dark} />
        </div>

        {/* RIGHT 4 COLS */}
        <div className="lg:col-span-4 space-y-4">
          <div className={`rounded-xl border p-4 space-y-4 text-xs ${dark ? "bg-[#0d1526] border-slate-800" : "bg-white border-slate-200"}`}>
            <div>
              <span className={`block mb-1.5 font-medium ${dark ? "text-slate-300" : "text-slate-700"}`}>Client Retry Strategy</span>
              <div className="grid grid-cols-1 gap-1.5">
                {(
                  [
                    { id: "immediate-storm", label: "Immediate Retry (Storm!)" },
                    { id: "exponential-jitter", label: "Exponential Backoff + Jitter" },
                    { id: "none", label: "No Retries" },
                  ] as { id: RetryPolicy; label: string }[]
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      updateConfig(
                        { ...config, retryPolicy: p.id },
                        false,
                        0,
                        `Switched client retry strategy to ${p.label}`
                      )
                    }
                    className={`py-1.5 px-2.5 text-left rounded-lg border font-semibold cursor-pointer transition-colors ${
                      config.retryPolicy === p.id
                        ? "border-blue-500 bg-blue-600 text-white"
                        : dark
                          ? "border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
                          : "border-slate-200 bg-slate-50 text-slate-700"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className={`block mb-1.5 font-medium ${dark ? "text-slate-300" : "text-slate-700"}`}>Algorithm</span>
              <div className={`grid grid-cols-2 rounded-lg p-0.5 border ${dark ? "bg-slate-900 border-slate-700" : "bg-slate-100 border-slate-200"}`}>
                {(["token-bucket", "sliding-window"] as const).map((alg) => (
                  <button
                    key={alg}
                    type="button"
                    onClick={() => updateConfig({ ...config, algorithm: alg }, false, 0, `Switched rate limiter to ${alg}`)}
                    className={`py-1.5 rounded-md font-semibold cursor-pointer ${
                      config.algorithm === alg ? "bg-blue-600 text-white" : "text-slate-400"
                    }`}
                  >
                    {alg === "token-bucket" ? "Token Bucket" : "Sliding Win"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className={dark ? "text-slate-300" : "text-slate-700"}>Incoming Traffic</span>
                <span className="font-mono text-sky-400 font-semibold">{config.incomingRps} req/s</span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                step={1}
                value={config.incomingRps}
                onChange={(e) => updateConfig({ ...config, incomingRps: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className={dark ? "text-slate-300" : "text-slate-700"}>Rate Limit</span>
                <span className="font-mono text-sky-400 font-semibold">{config.limitRps} req/s</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={config.limitRps}
                onChange={(e) => updateConfig({ ...config, limitRps: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className={dark ? "text-slate-300" : "text-slate-700"}>Burst Capacity</span>
                <span className="font-mono text-sky-400 font-semibold">{config.burstCapacity} tokens</span>
              </div>
              <input
                type="range"
                min={5}
                max={120}
                step={5}
                value={config.burstCapacity}
                onChange={(e) => updateConfig({ ...config, burstCapacity: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/70">
              <button
                type="button"
                onClick={() => {
                  setSim((prev) => stepRateLimitSim(triggerRateLimitSpike(prev, 60), 0.15));
                  setSpikeFlash(true);
                  window.setTimeout(() => setSpikeFlash(false), 600);
                }}
                className={`col-span-2 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                  spikeFlash ? "bg-amber-400 text-slate-950 scale-95" : "bg-rose-600 hover:bg-rose-500 text-white"
                }`}
              >
                <Flame className="h-3.5 w-3.5" /> {spikeFlash ? "Spiked +60!" : "Traffic Spike +60"}
              </button>
              <button
                type="button"
                onClick={() => updateConfig(config, true)}
                className={`inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  dark ? "bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-200" : "bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800"
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
          </div>

          <div className={`rounded-xl border p-4 space-y-2.5 text-xs ${dark ? "bg-[#0d1526] border-slate-800 text-slate-300" : "bg-white border-slate-200 text-slate-700"}`}>
            <h2 className={`font-bold text-xs ${dark ? "text-white" : "text-slate-900"}`}>Try this</h2>
            <ul className="space-y-2 list-disc pl-4 leading-relaxed">
              <li>
                Keep <strong className={dark ? "text-white" : "text-slate-900"}>Immediate Retry (Storm!)</strong> active
                and click <strong className="text-rose-400">Traffic Spike +60</strong> — watch orange retry orbs loop
                back and amplify load 2–4×.
              </li>
              <li>
                Switch to <strong className="text-emerald-400">Exponential Backoff + Jitter</strong> — watch the retry
                loop clear and wasted 429 API Gateway spend drop.
              </li>
              <li>
                Raise <strong className={dark ? "text-white" : "text-slate-900"}>Burst Capacity</strong> to 100 to watch
                the 3D token tank absorb spikes cleanly.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
