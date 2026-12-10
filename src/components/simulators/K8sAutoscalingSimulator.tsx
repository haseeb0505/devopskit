"use client";

import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Moon,
  Sun,
  Flame,
  TrendingDown,
  Box,
  Layers,
} from "lucide-react";
import {
  createK8sSimState,
  stepK8sSim,
  getClusterSummary,
  type K8sSimConfig,
  type K8sAutoscalingState,
} from "@/lib/simulators/k8sAutoscaling";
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

const PRESETS: { label: string; config: K8sSimConfig }[] = [
  {
    label: "Balanced Microservices",
    config: {
      podCpu: 1.0,
      podMemGiB: 2.0,
      daemonSetCpu: 0.5,
      daemonSetMemGiB: 1.5,
      targetReplicas: 20,
      useSpotForKarpenter: true,
      mixedWorkload: false,
    },
  },
  {
    label: "Memory-Heavy JVM",
    config: {
      podCpu: 1.0,
      podMemGiB: 6.0,
      daemonSetCpu: 0.5,
      daemonSetMemGiB: 1.5,
      targetReplicas: 16,
      useSpotForKarpenter: true,
      mixedWorkload: true,
    },
  },
  {
    label: "On-Demand Only",
    config: {
      podCpu: 1.0,
      podMemGiB: 2.5,
      daemonSetCpu: 0.5,
      daemonSetMemGiB: 1.5,
      targetReplicas: 24,
      useSpotForKarpenter: false,
      mixedWorkload: false,
    },
  },
];

export default function K8sAutoscalingSimulator() {
  const [config, setConfig] = useState<K8sSimConfig>(PRESETS[0].config);
  const [sim, setSim] = useState<K8sAutoscalingState>(() => createK8sSimState(PRESETS[0].config));
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [dark, setDark] = useState(true);
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [spikeFlash, setSpikeFlash] = useState(false);

  const camRef = useRef({ yaw: 0.65, pitch: 0.56, dragging: false, lastX: 0, lastY: 0 });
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
      setSim((prev) => stepK8sSim(prev, 0.2 * speed));
    }, 180);
    return () => window.clearInterval(id);
  }, [running, speed]);

  // 60fps 3D/2D Race Canvas: Left = Cluster Autoscaler Nodes | Right = Karpenter Nodes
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
          const caSum = getClusterSummary(st.clusterAutoscaler);
          const karpSum = getClusterSummary(st.karpenter);
          drawGridFloor(ctx, cam, 5, 1, isDark);

          // HPA / Traffic source node at front-left
          const hpaPos = { x: -3.4, y: 0.12, z: 0 };
          drawPrism(ctx, cam, hpaPos.x, hpaPos.z, 0.95, 0.95, 0.65, {
            top: "#a855f7",
            left: "#6b21a8",
            right: "#7e22ce",
            glow: "rgba(168,85,247,0.45)",
          });

          // Cluster Autoscaler nodes (back-left row, z = -2.2..-0.8)
          const caNodes = st.clusterAutoscaler.nodes.slice(0, 10);
          caNodes.forEach((node, i) => {
            const nx = -0.8 + (i % 5) * 1.05;
            const nz = -2.4 + Math.floor(i / 5) * 1.15;
            const isBooting = node.state === "booting";
            const isIdle = node.state === "ready" && node.podCount === 0;
            const util = Math.max(node.usedCpu / node.cpuCapacity, node.usedMemGiB / node.memCapacityGiB);
            const hTower = isBooting ? 0.55 : Math.max(0.45, 0.5 + util * 1.8);

            drawLink3D(ctx, cam, hpaPos, { x: nx, y: 0.12, z: nz }, "rgba(245,158,11,0.25)", 1.2);
            drawPrism(ctx, cam, nx, nz, 0.72, 0.72, hTower, isBooting
              ? { top: "#60a5fa", left: "#1d4ed8", right: "#2563eb", glow: "rgba(59,130,246,0.5)" }
              : isIdle
                ? { top: "#fbbf24", left: "#b45309", right: "#d97706", glow: "rgba(245,158,11,0.5)" }
                : { top: "#f59e0b", left: "#92400e", right: "#b45309", stroke: "rgba(255,255,255,0.16)" }
            );

            if (!isBooting && !isIdle && i < 4) {
              const p = (animTime * 0.8 + i * 0.23) % 1;
              drawGlowingOrb(
                ctx,
                cam,
                {
                  x: hpaPos.x + (nx - hpaPos.x) * p,
                  y: 0.25 + Math.sin(p * Math.PI) * 0.22,
                  z: hpaPos.z + (nz - hpaPos.z) * p,
                },
                3.4,
                "#fbbf24"
              );
            }
          });

          // Karpenter nodes (front-right row, z = 1.2..2.5)
          const karpNodes = st.karpenter.nodes.slice(0, 10);
          karpNodes.forEach((node, i) => {
            const nx = -0.8 + (i % 5) * 1.05;
            const nz = 1.2 + Math.floor(i / 5) * 1.15;
            const isBooting = node.state === "booting";
            const util = Math.max(node.usedCpu / node.cpuCapacity, node.usedMemGiB / node.memCapacityGiB);
            const sizeScale = Math.min(1.2, 0.65 + node.cpuCapacity / 24);
            const hTower = isBooting ? 0.55 : Math.max(0.45, (0.45 + util * 1.7) * sizeScale);

            drawLink3D(ctx, cam, hpaPos, { x: nx, y: 0.12, z: nz }, "rgba(16,185,129,0.3)", 1.3);
            drawPrism(ctx, cam, nx, nz, 0.72, 0.72, hTower, isBooting
              ? { top: "#38bdf8", left: "#0369a1", right: "#0284c7", glow: "rgba(56,189,248,0.55)" }
              : { top: "#34d399", left: "#047857", right: "#059669", glow: "rgba(16,185,129,0.45)", stroke: "rgba(255,255,255,0.18)" }
            );

            if (!isBooting && i < 4) {
              const p = (animTime * 0.9 + i * 0.27) % 1;
              drawGlowingOrb(
                ctx,
                cam,
                {
                  x: hpaPos.x + (nx - hpaPos.x) * p,
                  y: 0.25 + Math.sin(p * Math.PI) * 0.22,
                  z: hpaPos.z + (nz - hpaPos.z) * p,
                },
                3.5,
                "#34d399"
              );
            }
          });

          // Floating labels
          drawLabelPill(ctx, cam, { x: hpaPos.x, y: 0.95, z: hpaPos.z }, "HPA Demand", `${st.config.targetReplicas} pods`, isDark);
          drawLabelPill(
            ctx,
            cam,
            { x: 1.2, y: 2.3, z: -2.2 },
            `Cluster Autoscaler (${caSum.nodeCount} nodes)`,
            `$${caSum.monthlyCost.toLocaleString()}/mo · ${caSum.pendingPods} pending`,
            isDark
          );
          drawLabelPill(
            ctx,
            cam,
            { x: 1.2, y: 2.3, z: 1.6 },
            `Karpenter (${karpSum.nodeCount} nodes)`,
            `$${karpSum.monthlyCost.toLocaleString()}/mo · ${karpSum.pendingPods} pending`,
            isDark
          );
        }
      }
      rafId = window.requestAnimationFrame(render);
    };
    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const updateConfig = (next: K8sSimConfig, reset = false, eventText?: string) => {
    setConfig(next);
    if (reset) {
      setSim(createK8sSimState(next));
    } else {
      setSim((prev) => {
        const events = eventText
          ? [{ id: prev.nextEventId, timeSec: prev.timeSec, kind: "warn" as const, text: eventText }, ...prev.events].slice(0, 14)
          : prev.events;
        return stepK8sSim({ ...prev, config: next, events, nextEventId: prev.nextEventId + (eventText ? 1 : 0) }, 0.15);
      });
    }
  };

  const ca = getClusterSummary(sim.clusterAutoscaler);
  const karp = getClusterSummary(sim.karpenter);
  const monthlySavings = Math.max(0, ca.monthlyCost - karp.monthlyCost);
  const savingsPct = ca.monthlyCost > 0 ? Math.round((monthlySavings / ca.monthlyCost) * 100) : 0;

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
              setSim((s) => stepK8sSim(s, 0.25));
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
                  camRef.current.yaw = 0.65;
                  camRef.current.pitch = 0.56;
                }}
              />
            </div>

            {/* Integrated 5-Column KPI Footer */}
            <div className={`grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x border-t ${dark ? "divide-slate-800 border-slate-800 bg-[#0b1324]" : "divide-slate-200 border-slate-200 bg-slate-50"}`}>
              <div className="p-3">
                <div className="text-lg font-extrabold font-mono text-amber-400">
                  ${ca.monthlyCost.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400">CA $/mo ({ca.nodeCount}n)</div>
              </div>
              <div className="p-3">
                <div className="text-lg font-extrabold font-mono text-emerald-400">
                  ${karp.monthlyCost.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400">Karpenter $/mo ({karp.nodeCount}n)</div>
              </div>
              <div className="p-3">
                <div className="text-lg font-extrabold font-mono text-cyan-400">
                  -{savingsPct}%
                </div>
                <div className="text-[11px] text-slate-400">Saves ${monthlySavings}/mo</div>
              </div>
              <div className="p-3">
                <div className={`text-lg font-extrabold font-mono ${ca.pendingPods > 0 ? "text-rose-400" : "text-slate-300"}`}>
                  {ca.pendingPods}
                </div>
                <div className="text-[11px] text-slate-400">CA pending pods</div>
              </div>
              <div className="p-3">
                <div className={`text-lg font-extrabold font-mono ${karp.pendingPods > 0 ? "text-sky-400" : "text-emerald-400"}`}>
                  {karp.pendingPods}
                </div>
                <div className="text-[11px] text-slate-400">Karpenter pending</div>
              </div>
            </div>
          </div>

          <TelemetryChart
            primarySeries={sim.caMonthlyHistory}
            primaryLabel="Cluster Autoscaler ($/mo)"
            primaryColor="#f59e0b"
            secondarySeries={sim.karpMonthlyHistory}
            secondaryLabel="Karpenter ($/mo)"
            secondaryColor="#34d399"
            barsSeries={sim.caPendingHistory}
            barsLabel="CA Pending Pods"
            dark={dark}
          />

          <EventLog events={sim.events} dark={dark} />
        </div>

        {/* RIGHT 4 COLS */}
        <div className="lg:col-span-4 space-y-4">
          <div className={`rounded-xl border p-4 space-y-4 text-xs ${dark ? "bg-[#0d1526] border-slate-800" : "bg-white border-slate-200"}`}>
            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className={dark ? "text-slate-300" : "text-slate-700"}>Target Pod Replicas</span>
                <span className="font-mono text-sky-400 font-semibold">{config.targetReplicas} pods</span>
              </div>
              <input
                type="range"
                min={4}
                max={90}
                step={2}
                value={config.targetReplicas}
                onChange={(e) => updateConfig({ ...config, targetReplicas: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className={dark ? "text-slate-300" : "text-slate-700"}>Pod CPU Request</span>
                <span className="font-mono text-sky-400 font-semibold">{config.podCpu.toFixed(1)} vCPU</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={3.0}
                step={0.5}
                value={config.podCpu}
                onChange={(e) => updateConfig({ ...config, podCpu: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className={dark ? "text-slate-300" : "text-slate-700"}>Pod RAM Request</span>
                <span className="font-mono text-sky-400 font-semibold">{config.podMemGiB.toFixed(1)} GiB</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={8.0}
                step={0.5}
                value={config.podMemGiB}
                onChange={(e) => updateConfig({ ...config, podMemGiB: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <label className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer ${dark ? "border-slate-700 bg-slate-900/70" : "border-slate-200 bg-slate-50"}`}>
              <span className="font-medium">Karpenter Spot Instances</span>
              <input
                type="checkbox"
                checked={config.useSpotForKarpenter}
                onChange={(e) => updateConfig({ ...config, useSpotForKarpenter: e.target.checked }, true)}
                className="accent-emerald-500 h-4 w-4"
              />
            </label>

            {/* Action / Chaos Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/70">
              <button
                type="button"
                onClick={() => {
                  const nextReplicas = Math.min(90, config.targetReplicas + 25);
                  updateConfig({ ...config, targetReplicas: nextReplicas }, false, `HPA spike: scaled target to ${nextReplicas} replicas (+25 pods)`);
                  setSpikeFlash(true);
                  window.setTimeout(() => setSpikeFlash(false), 600);
                }}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                  spikeFlash ? "bg-rose-500 text-white scale-95" : "bg-blue-600 hover:bg-blue-500 text-white"
                }`}
              >
                <Flame className="h-3.5 w-3.5" /> {spikeFlash ? "Spiked +25!" : "+25 Pod Spike"}
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextReplicas = Math.max(4, Math.round(config.targetReplicas * 0.3));
                  updateConfig({ ...config, targetReplicas: nextReplicas }, false, `Traffic dropped 70% — scaled down to ${nextReplicas} replicas`);
                }}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                <TrendingDown className="h-3.5 w-3.5" /> Drop -70%
              </button>
              <button
                type="button"
                onClick={() => updateConfig(config, true)}
                className={`col-span-2 inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  dark ? "bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-200" : "bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800"
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Clusters
              </button>
            </div>
          </div>

          <div className={`rounded-xl border p-4 space-y-2.5 text-xs ${dark ? "bg-[#0d1526] border-slate-800 text-slate-300" : "bg-white border-slate-200 text-slate-700"}`}>
            <h3 className={`font-bold text-xs ${dark ? "text-white" : "text-slate-900"}`}>Try this</h3>
            <ul className="space-y-2 list-disc pl-4 leading-relaxed">
              <li>
                Hit <strong className={dark ? "text-white" : "text-slate-900"}>+25 Pod Spike</strong> — watch green
                Karpenter towers clear pending pods in ~1s while amber CA towers queue red pending bars.
              </li>
              <li>
                Click <strong className="text-cyan-400">Drop -70%</strong> — Karpenter consolidates empty nodes
                immediately while CA keeps paying for idle amber towers during its 10-min cooldown.
              </li>
              <li>
                Uncheck <strong className={dark ? "text-white" : "text-slate-900"}>Karpenter Spot Instances</strong> to
                see On-Demand Graviton right-sizing savings alone.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
