"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, StepForward, Moon, Sun, Flame, Box, Layers } from "lucide-react";
import {
  createServerlessSimState,
  stepServerlessSim,
  triggerServerlessBurst,
  getServerlessSummary,
  type ServerlessSimConfig,
  type ServerlessSimState,
} from "@/lib/simulators/serverlessConcurrency";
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

const PRESETS: { label: string; config: ServerlessSimConfig }[] = [
  {
    label: "High-Conc Web API",
    config: { incomingRps: 45, avgDurationMs: 250, memoryMB: 512, cloudRunConcurrency: 25, lambdaArch: "x86" },
  },
  {
    label: "Slow DB-Bound SaaS",
    config: { incomingRps: 30, avgDurationMs: 800, memoryMB: 1024, cloudRunConcurrency: 40, lambdaArch: "arm" },
  },
  {
    label: "Low-Traffic Worker",
    config: { incomingRps: 2, avgDurationMs: 180, memoryMB: 256, cloudRunConcurrency: 1, lambdaArch: "arm" },
  },
];

export default function ServerlessConcurrencySimulator() {
  const [config, setConfig] = useState<ServerlessSimConfig>(PRESETS[0].config);
  const [sim, setSim] = useState<ServerlessSimState>(() => createServerlessSimState(PRESETS[0].config));
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [dark, setDark] = useState(true);
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [spikeFlash, setSpikeFlash] = useState(false);

  const camRef = useRef({ yaw: 0.66, pitch: 0.56, dragging: false, lastX: 0, lastY: 0 });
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
      setSim((prev) => stepServerlessSim(prev, 0.12 * speed));
    }, 120);
    return () => window.clearInterval(id);
  }, [running, speed]);

  // 60fps 3D/2D Serverless Concurrency Canvas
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
            scale: Math.min(w, h) * 0.11,
            yaw: camRef.current.yaw,
            pitch: camRef.current.pitch,
            mode: viewModeRef.current,
          };

          const st = simRef.current;
          const sum = getServerlessSummary(st);
          drawGridFloor(ctx, cam, 5, 1, isDark);

          const gwPos = { x: -3.4, y: 0.12, z: 0 };
          drawPrism(ctx, cam, gwPos.x, gwPos.z, 0.95, 0.95, 0.7, {
            top: "#a855f7",
            left: "#6b21a8",
            right: "#7e22ce",
            glow: "rgba(168,85,247,0.45)",
          });

          // Back cluster: AWS Lambda 1:1 microVM cubes (up to 16)
          const visibleEnvs = st.inFlight.slice(0, 16);
          visibleEnvs.forEach((req, i) => {
            const x = -0.9 + (i % 6) * 0.75;
            const z = -2.5 + Math.floor(i / 6) * 0.8;
            if (i < 6) drawLink3D(ctx, cam, gwPos, { x, y: 0.12, z }, "rgba(245,158,11,0.22)", 1.1);
            drawPrism(
              ctx,
              cam,
              x,
              z,
              0.46,
              0.46,
              req.wasColdStart ? 1.15 : 0.72,
              req.wasColdStart
                ? { top: "#fb7185", left: "#be123c", right: "#e11d48", glow: "rgba(244,63,94,0.6)" }
                : { top: "#fbbf24", left: "#b45309", right: "#d97706", stroke: "rgba(255,255,255,0.15)" }
            );
            if (i < 4) {
              const p = (animTime * 0.9 + i * 0.25) % 1;
              drawGlowingOrb(
                ctx,
                cam,
                { x: gwPos.x + (x - gwPos.x) * p, y: 0.25 + Math.sin(p * Math.PI) * 0.2, z: gwPos.z + (z - gwPos.z) * p },
                3.2,
                req.wasColdStart ? "#fb7185" : "#fbbf24"
              );
            }
          });

          // Front cluster: Google Cloud Run multi-concurrency container towers
          const contCount = Math.min(5, Math.max(1, sum.cloudRunActiveContainers));
          for (let i = 0; i < contCount; i++) {
            const x = -0.6 + i * 1.15;
            const z = 1.6;
            const load = Math.min(
              1,
              Math.max(0.15, (st.inFlight.length - i * st.config.cloudRunConcurrency) / Math.max(1, st.config.cloudRunConcurrency))
            );
            drawLink3D(ctx, cam, gwPos, { x, y: 0.12, z }, "rgba(56,189,248,0.35)", 1.5);
            drawPrism(ctx, cam, x, z, 0.78, 0.78, 0.55 + load * 1.85, {
              top: "#38bdf8",
              left: "#0369a1",
              right: "#0284c7",
              glow: "rgba(56,189,248,0.5)",
              stroke: "rgba(255,255,255,0.18)",
            });
            const p = (animTime * 1.0 + i * 0.29) % 1;
            drawGlowingOrb(
              ctx,
              cam,
              { x: gwPos.x + (x - gwPos.x) * p, y: 0.25 + Math.sin(p * Math.PI) * 0.22, z: gwPos.z + (z - gwPos.z) * p },
              3.6,
              "#38bdf8"
            );
          }

          drawLabelPill(ctx, cam, { x: gwPos.x, y: 1.0, z: gwPos.z }, "HTTP Traffic", `${sum.effectiveRps} req/s`, isDark);
          drawLabelPill(
            ctx,
            cam,
            { x: 1.0, y: 1.75, z: -2.2 },
            `AWS Lambda (${sum.lambdaActiveEnvs} envs)`,
            `$${sum.lambdaMonthlyUSD.toLocaleString()}/mo · ${sum.lambdaColdStarts} cold`,
            isDark
          );
          drawLabelPill(
            ctx,
            cam,
            { x: 1.0, y: 2.35, z: 1.6 },
            `Cloud Run (${sum.cloudRunActiveContainers} containers)`,
            `$${sum.cloudRunMonthlyUSD.toLocaleString()}/mo · ${sum.cloudRunColdStarts} cold`,
            isDark
          );
        }
      }
      rafId = window.requestAnimationFrame(render);
    };
    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const updateConfig = (next: ServerlessSimConfig, reset = false, eventText?: string) => {
    setConfig(next);
    if (reset) {
      setSim(createServerlessSimState(next));
    } else {
      setSim((prev) => {
        const events = eventText
          ? [{ id: prev.nextEventId, timeSec: prev.timeSec, kind: "info" as const, text: eventText }, ...prev.events].slice(0, 14)
          : prev.events;
        return { ...prev, config: next, events, nextEventId: prev.nextEventId + (eventText ? 1 : 0) };
      });
    }
  };

  const s = getServerlessSummary(sim);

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
              setSim((prev) => stepServerlessSim(prev, 0.15));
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
              onClick={() => updateConfig(p.config, true)}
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
                  camRef.current.yaw = 0.66;
                  camRef.current.pitch = 0.56;
                }}
              />
            </div>

            {/* Integrated 5-Column KPI Footer */}
            <div className={`grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x border-t ${dark ? "divide-slate-800 border-slate-800 bg-[#0b1324]" : "divide-slate-200 border-slate-200 bg-slate-50"}`}>
              <div className="p-3">
                <div className="text-lg font-extrabold font-mono text-amber-400">
                  ${s.lambdaMonthlyUSD.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400">Lambda $/mo ({s.lambdaActiveEnvs} envs)</div>
              </div>
              <div className="p-3">
                <div className="text-lg font-extrabold font-mono text-sky-400">
                  ${s.cloudRunMonthlyUSD.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400">Cloud Run $/mo ({s.cloudRunActiveContainers}c)</div>
              </div>
              <div className="p-3">
                <div className="text-lg font-extrabold font-mono text-emerald-400">
                  ${s.monthlyDiffUSD.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400">Saves ({s.cheaper === "Google Cloud Run" ? "Cloud Run" : s.cheaper})</div>
              </div>
              <div className="p-3">
                <div className={`text-lg font-extrabold font-mono ${s.lambdaColdStarts > 0 ? "text-rose-400" : "text-slate-300"}`}>
                  {s.lambdaColdStarts}
                </div>
                <div className="text-[11px] text-slate-400">Lambda cold starts</div>
              </div>
              <div className="p-3">
                <div className="text-lg font-extrabold font-mono text-cyan-400">
                  {s.cloudRunColdStarts}
                </div>
                <div className="text-[11px] text-slate-400">Cloud Run cold starts</div>
              </div>
            </div>
          </div>

          <TelemetryChart
            primarySeries={sim.lambdaMonthlyHistory}
            primaryLabel="AWS Lambda ($/mo)"
            primaryColor="#f59e0b"
            secondarySeries={sim.cloudRunMonthlyHistory}
            secondaryLabel="Google Cloud Run ($/mo)"
            secondaryColor="#38bdf8"
            barsSeries={sim.coldStartTickHistory}
            barsLabel="Lambda Cold Starts"
            dark={dark}
          />

          <EventLog events={sim.events} dark={dark} />
        </div>

        {/* RIGHT 4 COLS */}
        <div className="lg:col-span-4 space-y-4">
          <div className={`rounded-xl border p-4 space-y-4 text-xs ${dark ? "bg-[#0d1526] border-slate-800" : "bg-white border-slate-200"}`}>
            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className={dark ? "text-slate-300" : "text-slate-700"}>Steady Traffic</span>
                <span className="font-mono text-sky-400 font-semibold">{config.incomingRps} req/s</span>
              </div>
              <input
                type="range"
                min={1}
                max={120}
                step={1}
                value={config.incomingRps}
                onChange={(e) => updateConfig({ ...config, incomingRps: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className={dark ? "text-slate-300" : "text-slate-700"}>Avg Latency</span>
                <span className="font-mono text-sky-400 font-semibold">{config.avgDurationMs} ms</span>
              </div>
              <input
                type="range"
                min={50}
                max={1500}
                step={50}
                value={config.avgDurationMs}
                onChange={(e) => updateConfig({ ...config, avgDurationMs: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className={dark ? "text-slate-300" : "text-slate-700"}>Cloud Run Concurrency</span>
                <span className="font-mono text-sky-400 font-semibold">{config.cloudRunConcurrency} req/cont</span>
              </div>
              <input
                type="range"
                min={1}
                max={80}
                step={1}
                value={config.cloudRunConcurrency}
                onChange={(e) => updateConfig({ ...config, cloudRunConcurrency: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <span className={`block mb-1.5 font-medium ${dark ? "text-slate-300" : "text-slate-700"}`}>Lambda Architecture</span>
              <div className={`grid grid-cols-2 rounded-lg p-0.5 border ${dark ? "bg-slate-900 border-slate-700" : "bg-slate-100 border-slate-200"}`}>
                {(["x86", "arm"] as const).map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() =>
                      updateConfig(
                        { ...config, lambdaArch: a },
                        false,
                        a === "arm" ? "Switched Lambda to Arm64 (Graviton) — 20% lower GB-second rate" : "Switched Lambda to x86_64"
                      )
                    }
                    className={`py-1.5 rounded-md font-mono font-semibold cursor-pointer ${
                      config.lambdaArch === a ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {a === "arm" ? "Arm64 (-20%)" : "x86_64"}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/70">
              <button
                type="button"
                onClick={() => {
                  setSim((prev) => stepServerlessSim(triggerServerlessBurst(prev, 70), 0.12));
                  setSpikeFlash(true);
                  window.setTimeout(() => setSpikeFlash(false), 600);
                }}
                className={`col-span-2 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                  spikeFlash ? "bg-rose-500 text-white scale-95" : "bg-blue-600 hover:bg-blue-500 text-white"
                }`}
              >
                <Flame className="h-3.5 w-3.5" /> {spikeFlash ? "Burst +70!" : "+70 Req/s Spike"}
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
                Hit <strong className={dark ? "text-white" : "text-slate-900"}>+70 Req/s Spike</strong> — watch rose
                cold-start cubes flash on the Lambda side while 1–2 blue Cloud Run towers absorb the burst.
              </li>
              <li>
                Drag <strong className={dark ? "text-white" : "text-slate-900"}>Cloud Run Concurrency</strong> down to{" "}
                <strong>1</strong> — watch Arm64 Lambda beat Cloud Run on price for CPU-bound work.
              </li>
              <li>
                Raise <strong className={dark ? "text-white" : "text-slate-900"}>Avg Latency</strong> to 1,000 ms to see
                Lambda pay for idle I/O wait while Cloud Run multiplexes requests cheaply.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
