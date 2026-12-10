"use client";

import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Skull,
  HeartPulse,
  Zap,
  Sun,
  Moon,
  Box,
  Layers,
  Flame,
} from "lucide-react";
import {
  DEFAULT_MULTI_AZ_CONFIG,
  createMultiAzLbState,
  stepMultiAzLbSim,
  crashServer,
  recoverAllServers,
  triggerLbSpike,
  type LbAlgorithm,
  type MultiAzLbConfig,
  type MultiAzLbSimState,
} from "@/lib/simulators/multiAzLoadBalancing";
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

const SPEEDS = [0.5, 1, 2, 4] as const;

export default function MultiAzLoadBalancerSimulator() {
  const [sim, setSim] = useState<MultiAzLbSimState>(() =>
    createMultiAzLbState(DEFAULT_MULTI_AZ_CONFIG)
  );
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState<number>(1);
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [dark, setDark] = useState(true);
  const [actionFlash, setActionFlash] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef(sim);
  simRef.current = sim;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const runningRef = useRef(running);
  runningRef.current = running;
  const cameraRef = useRef({ yaw: 0.68, pitch: 0.54 });
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  useEffect(() => {
    if (!running) return;
    const ms = Math.max(120, Math.round(700 / speed));
    const id = window.setInterval(() => {
      setSim((prev) => stepMultiAzLbSim(prev, 1));
    }, ms);
    return () => window.clearInterval(id);
  }, [running, speed]);

  useEffect(() => {
    let raf = 0;
    let lastMs = performance.now();
    let animTimeSec = 0;

    const render = (nowMs: number) => {
      const dtSec = Math.min(0.1, (nowMs - lastMs) / 1000);
      lastMs = nowMs;
      if (runningRef.current) {
        animTimeSec += dtSec * speedRef.current;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const dpr = window.devicePixelRatio || 1;
          const rect = canvas.getBoundingClientRect();
          const w = Math.max(320, Math.floor(rect.width));
          const h = Math.max(340, Math.floor(rect.height));
          if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
            canvas.width = w * dpr;
            canvas.height = h * dpr;
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, h);

          ctx.fillStyle = dark ? "#070c18" : "#f8fafc";
          ctx.fillRect(0, 0, w, h);

          const s = simRef.current;
          const cam: IsoCamera = {
            cx: w * 0.48,
            cy: h * 0.56,
            scale: Math.min(w, h) * 0.084,
            yaw: cameraRef.current.yaw,
            pitch: cameraRef.current.pitch,
            mode: viewMode,
          };

          drawGridFloor(ctx, cam, 5, 1, dark);

          const usersPos = { x: -4.0, y: 0.45, z: 0 };
          const lbPos = { x: -1.6, y: 0.45, z: 0 };

          // Server coordinates along a diagonal/column arc grouped by AZ
          const total = s.servers.length;
          const serverCoords = s.servers.map((srv, idx) => {
            const zSpan = 4.8;
            const z = total === 1 ? 0 : -zSpan / 2 + (idx / (total - 1)) * zSpan;
            const x = 2.4;
            return { srv, pos: { x, y: 0.45, z } };
          });

          // Ingress link
          drawLink3D(ctx, cam, usersPos, lbPos, dark ? "rgba(56,189,248,0.55)" : "rgba(2,132,199,0.5)", 2.2);

          // LB -> Server links
          for (const { srv, pos } of serverCoords) {
            const isDead = srv.status === "ejected";
            const isFailing = srv.status === "failing";
            const isCrossAz = s.config.algorithm !== "az-aware";
            const linkColor = isDead
              ? "rgba(71,85,105,0.22)"
              : isFailing
                ? "rgba(244,63,94,0.75)"
                : isCrossAz
                  ? "rgba(245,158,11,0.45)"
                  : "rgba(52,211,153,0.6)";
            drawLink3D(ctx, cam, lbPos, pos, linkColor, isDead ? 1 : 1.8);
          }

          // Users Prism
          drawPrism(ctx, cam, usersPos.x, usersPos.z, 1.15, 1.15, 0.95, {
            top: "#818cf8",
            left: "#4f46e5",
            right: "#3730a3",
          });

          // Load Balancer Prism
          drawPrism(ctx, cam, lbPos.x, lbPos.z, 1.35, 1.35, 0.9, {
            top: "#a855f7",
            left: "#7e22ce",
            right: "#581c87",
            glow: "rgba(168,85,247,0.45)",
          });

          // Backend Server Prisms
          for (const { srv, pos } of serverCoords) {
            const isDead = srv.status === "ejected";
            const isFailing = srv.status === "failing";
            const utilFrac = Math.min(1, srv.utilizationPct / 100);
            const hBar = isDead ? 0.18 : 0.35 + utilFrac * 1.75;

            const colors = isDead
              ? { top: "#334155", left: "#1e293b", right: "#0f172a" }
              : isFailing || srv.utilizationPct > 100
                ? {
                    top: "#fb7185",
                    left: "#e11d48",
                    right: "#9f1239",
                    glow: "rgba(244,63,94,0.55)",
                  }
                : srv.utilizationPct > 75
                  ? { top: "#fbbf24", left: "#d97706", right: "#b45309" }
                  : { top: "#38bdf8", left: "#0284c7", right: "#0369a1" };

            drawPrism(ctx, cam, pos.x, pos.z, 0.85, 0.72, hBar, colors);

            drawLabelPill(
              ctx,
              cam,
              { x: pos.x, y: hBar + 0.25, z: pos.z },
              srv.id,
              isDead
                ? "EJECTED"
                : isFailing
                  ? `CRASH (${srv.failCountdownTicks}s)`
                  : `${srv.utilizationPct}%${srv.speedFactor < 1 ? " · slow" : ""}`,
              dark
            );
          }

          // Animated request orbs
          const activeServers = serverCoords.filter((c) => c.srv.status !== "ejected");
          const orbCount = Math.min(14, Math.max(4, Math.round(s.effectiveIncomingRps / 80)));
          for (let i = 0; i < orbCount; i++) {
            const phase = (animTimeSec * 0.85 + i / orbCount) % 1;
            if (phase < 0.36) {
              const t = phase / 0.36;
              const x = usersPos.x + (lbPos.x - usersPos.x) * t;
              drawGlowingOrb(ctx, cam, { x, y: 0.65, z: 0 }, 4.2, "#38bdf8");
            } else if (activeServers.length > 0) {
              const t = (phase - 0.36) / 0.64;
              const target = activeServers[i % activeServers.length];
              const x = lbPos.x + (target.pos.x - lbPos.x) * t;
              const z = lbPos.z + (target.pos.z - lbPos.z) * t;
              const isErr = target.srv.status === "failing" || target.srv.utilizationPct > 100;
              const orbColor = isErr
                ? "#fb7185"
                : s.config.algorithm === "az-aware"
                  ? "#34d399"
                  : "#fbbf24";
              drawGlowingOrb(ctx, cam, { x, y: 0.65 + Math.sin(t * Math.PI) * 0.22, z }, 4.2, orbColor);
            }
          }

          // Core labels
          drawLabelPill(
            ctx,
            cam,
            { x: usersPos.x, y: 1.35, z: usersPos.z },
            "Users",
            `${s.effectiveIncomingRps} req/s`,
            dark
          );
          drawLabelPill(
            ctx,
            cam,
            { x: lbPos.x, y: 1.35, z: lbPos.z },
            "Multi-AZ ALB",
            s.config.algorithm,
            dark
          );
        }
      }
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [viewMode, dark]);

  const updateConfig = (patch: Partial<MultiAzLbConfig>) => {
    setSim((prev) => createMultiAzLbState({ ...prev.config, ...patch }));
  };

  const applyPreset = (preset: "cross-az-trap" | "noisy-neighbor" | "az-aware-zero") => {
    if (preset === "cross-az-trap") {
      setSim(
        createMultiAzLbState({
          incomingRps: 600,
          serversPerAz: 2,
          capacityPerServer: 120,
          algorithm: "round-robin",
          avgPayloadKb: 128,
          noisyNeighbor: true,
        })
      );
    } else if (preset === "noisy-neighbor") {
      setSim(
        createMultiAzLbState({
          incomingRps: 560,
          serversPerAz: 2,
          capacityPerServer: 120,
          algorithm: "least-connections",
          avgPayloadKb: 96,
          noisyNeighbor: true,
        })
      );
    } else {
      setSim(
        createMultiAzLbState({
          incomingRps: 600,
          serversPerAz: 2,
          capacityPerServer: 120,
          algorithm: "az-aware",
          avgPayloadKb: 128,
          noisyNeighbor: false,
        })
      );
    }
  };

  const flash = (key: string) => {
    setActionFlash(key);
    window.setTimeout(() => setActionFlash(null), 650);
  };

  const hasDownServers = sim.servers.some((s) => s.status !== "healthy");

  return (
    <div
      className={`rounded-2xl border overflow-hidden shadow-lg transition-colors ${
        dark ? "bg-[#0a101f] border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900"
      }`}
    >
      {/* Top Cockpit Bar */}
      <div
        className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${
          dark ? "bg-[#0d1526] border-slate-800" : "bg-slate-50 border-slate-200"
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyPreset("cross-az-trap")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
              dark
                ? "border-rose-500/40 bg-rose-950/40 text-rose-300 hover:border-rose-400"
                : "border-rose-200 bg-rose-50 text-rose-700 hover:border-rose-400"
            }`}
          >
            Cross-AZ Tax Trap
          </button>
          <button
            type="button"
            onClick={() => applyPreset("noisy-neighbor")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
              dark
                ? "border-amber-500/40 bg-amber-950/40 text-amber-300 hover:border-amber-400"
                : "border-amber-200 bg-amber-50 text-amber-700 hover:border-amber-400"
            }`}
          >
            Noisy Neighbor (Least Conn)
          </button>
          <button
            type="button"
            onClick={() => applyPreset("az-aware-zero")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
              dark
                ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-300 hover:border-emerald-400"
                : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-400"
            }`}
          >
            AZ-Aware ($0 Cross-AZ)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {running ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            onClick={() => setSim((prev) => stepMultiAzLbSim(prev, 1))}
            title="Advance 1 tick"
            className={`p-1.5 rounded-lg border text-xs ${
              dark ? "border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            <StepForward className="h-3.5 w-3.5" />
          </button>
          <div className={`inline-flex rounded-lg border p-0.5 ${dark ? "border-slate-700 bg-slate-900" : "border-slate-300 bg-white"}`}>
            {SPEEDS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold transition-colors ${
                  speed === sp
                    ? "bg-blue-600 text-white"
                    : dark
                      ? "text-slate-400 hover:text-slate-200"
                      : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {sp === 0.5 ? "½×" : `${sp}×`}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSim(createMultiAzLbState(sim.config))}
            className={`p-1.5 rounded-lg border text-xs ${
              dark ? "border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            }`}
            title="Reset simulation"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            className={`p-1.5 rounded-lg border text-xs ${
              dark ? "border-slate-700 bg-slate-900 text-amber-300 hover:bg-slate-800" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            }`}
            title="Toggle cockpit theme"
          >
            {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-8 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800/70">
          <div
            className={`px-4 py-2 flex items-center justify-between text-xs border-b ${
              dark ? "bg-[#0a1120] border-slate-800/80" : "bg-slate-50/80 border-slate-200"
            }`}
          >
            <div className="inline-flex items-center gap-1">
              <span className="text-[11px] font-mono text-slate-500 mr-1">View</span>
              <button
                type="button"
                onClick={() => setViewMode("2d")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                  viewMode === "2d" ? "bg-sky-500 text-slate-950" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Layers className="h-3 w-3" /> 2D
              </button>
              <button
                type="button"
                onClick={() => setViewMode("3d")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                  viewMode === "3d" ? "bg-sky-500 text-slate-950" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Box className="h-3 w-3" /> 3D
              </button>
            </div>
            <span className="text-[11px] font-mono text-slate-500 hidden sm:inline">
              drag to orbit · double-click to reset
            </span>
          </div>

          <div className="relative h-[360px] sm:h-[400px] select-none">
            <canvas
              ref={canvasRef}
              className="w-full h-full cursor-grab active:cursor-grabbing block"
              onMouseDown={(e) => {
                dragRef.current = { active: true, x: e.clientX, y: e.clientY };
              }}
              onMouseMove={(e) => {
                if (!dragRef.current.active || viewMode !== "3d") return;
                const dx = e.clientX - dragRef.current.x;
                const dy = e.clientY - dragRef.current.y;
                dragRef.current = { active: true, x: e.clientX, y: e.clientY };
                cameraRef.current.yaw += dx * 0.008;
                cameraRef.current.pitch = Math.max(0.25, Math.min(1.25, cameraRef.current.pitch + dy * 0.006));
              }}
              onMouseUp={() => {
                dragRef.current.active = false;
              }}
              onMouseLeave={() => {
                dragRef.current.active = false;
              }}
              onDoubleClick={() => {
                cameraRef.current = { yaw: 0.68, pitch: 0.54 };
              }}
            />
          </div>

          {/* 5-Column KPI Footer */}
          <div
            className={`grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x border-t ${
              dark ? "bg-[#0d1526] border-slate-800 divide-slate-800" : "bg-slate-50 border-slate-200 divide-slate-200"
            }`}
          >
            <div className="p-3">
              <div className="text-[10px] font-mono uppercase text-slate-500">Served / s</div>
              <div className="text-lg font-extrabold font-mono tabular-nums text-sky-400">
                {sim.servedRps}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[10px] font-mono uppercase text-slate-500">Failed</div>
              <div
                className={`text-lg font-extrabold font-mono tabular-nums ${
                  sim.failedPct > 0 ? "text-rose-400" : "text-emerald-400"
                }`}
              >
                {sim.failedPct}%
              </div>
            </div>
            <div className="p-3">
              <div className="text-[10px] font-mono uppercase text-slate-500">p95 Response</div>
              <div
                className={`text-lg font-extrabold font-mono tabular-nums ${
                  sim.p95LatencyMs > 250 ? "text-rose-400" : "text-indigo-400"
                }`}
              >
                {sim.p95LatencyMs} ms
              </div>
            </div>
            <div className="p-3">
              <div className="text-[10px] font-mono uppercase text-slate-500">Cross-AZ Hops</div>
              <div
                className={`text-lg font-extrabold font-mono tabular-nums ${
                  sim.crossAzPct > 0 ? "text-amber-400" : "text-emerald-400"
                }`}
              >
                {sim.crossAzPct}%
              </div>
            </div>
            <div className="p-3 col-span-2 sm:col-span-1">
              <div className="text-[10px] font-mono uppercase text-slate-500">Cross-AZ Tax</div>
              <div
                className={`text-lg font-extrabold font-mono tabular-nums ${
                  sim.monthlyCrossAzCost > 0 ? "text-rose-400" : "text-emerald-400"
                }`}
              >
                ${Math.round(sim.monthlyCrossAzCost).toLocaleString()}/m
              </div>
            </div>
          </div>
        </div>

        {/* Right Controls */}
        <div className={`lg:col-span-4 p-4 space-y-5 ${dark ? "bg-[#0b1222]" : "bg-white"}`}>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400">Load-Balancing Algorithm</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "round-robin", label: "Round Robin" },
                  { id: "least-connections", label: "Least Conn" },
                  { id: "az-aware", label: "AZ-Aware" },
                ] as { id: LbAlgorithm; label: string }[]
              ).map((alg) => (
                <button
                  key={alg.id}
                  type="button"
                  onClick={() => updateConfig({ algorithm: alg.id })}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                    sim.config.algorithm === alg.id
                      ? "bg-blue-600 border-blue-500 text-white"
                      : dark
                        ? "border-slate-700 bg-slate-900 text-slate-300"
                        : "border-slate-300 bg-slate-50 text-slate-700"
                  }`}
                >
                  {alg.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3.5">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-400">Traffic Rate</span>
                <span className="font-mono font-semibold text-sky-400">
                  {sim.config.incomingRps} req/s
                </span>
              </div>
              <input
                type="range"
                min={120}
                max={1200}
                step={40}
                value={sim.config.incomingRps}
                onChange={(e) => updateConfig({ incomingRps: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-400">Servers per AZ (×3 AZs)</span>
                <span className="font-mono font-semibold text-sky-400">
                  {sim.config.serversPerAz} ({sim.config.serversPerAz * 3} total)
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={3}
                step={1}
                value={sim.config.serversPerAz}
                onChange={(e) => updateConfig({ serversPerAz: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-400">Avg Payload (Req + Res)</span>
                <span className="font-mono font-semibold text-sky-400">
                  {sim.config.avgPayloadKb} KB
                </span>
              </div>
              <input
                type="range"
                min={16}
                max={512}
                step={16}
                value={sim.config.avgPayloadKb}
                onChange={(e) => updateConfig({ avgPayloadKb: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <label className="flex items-center justify-between text-xs cursor-pointer pt-1">
              <span className="text-slate-400">Noisy-neighbor slow server (0.55×)</span>
              <input
                type="checkbox"
                checked={sim.config.noisyNeighbor}
                onChange={(e) => updateConfig({ noisyNeighbor: e.target.checked })}
                className="h-4 w-4 accent-blue-600"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setSim((prev) => stepMultiAzLbSim(triggerLbSpike(prev), 1));
                flash("spike");
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-all ${
                actionFlash === "spike"
                  ? "bg-sky-400 text-slate-950 border-sky-300 scale-[0.98]"
                  : "bg-blue-600 hover:bg-blue-500 text-white border-blue-500"
              }`}
            >
              <Zap className="h-3.5 w-3.5" /> Traffic Spike ×3
            </button>
            {hasDownServers ? (
              <button
                type="button"
                onClick={() => {
                  setSim((prev) => stepMultiAzLbSim(recoverAllServers(prev), 1));
                  flash("recover");
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500"
              >
                <HeartPulse className="h-3.5 w-3.5" /> Recover All
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSim((prev) => stepMultiAzLbSim(crashServer(prev), 1));
                  flash("crash");
                }}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-all ${
                  actionFlash === "crash"
                    ? "bg-rose-500 text-white border-rose-400 scale-[0.98]"
                    : "bg-rose-600/90 hover:bg-rose-500 text-white border-rose-500"
                }`}
              >
                <Skull className="h-3.5 w-3.5" /> Crash a Server
              </button>
            )}
          </div>

          <div
            className={`rounded-xl border p-3.5 space-y-2 text-xs ${
              dark ? "bg-[#0d1526] border-slate-800 text-slate-300" : "bg-slate-50 border-slate-200 text-slate-700"
            }`}
          >
            <div className="font-bold flex items-center gap-1.5 text-amber-400">
              <Flame className="h-3.5 w-3.5" /> Try this
            </div>
            <ul className="space-y-1.5 list-disc pl-4 text-[11px] leading-relaxed">
              <li>
                Compare <strong>Round Robin</strong> vs <strong>AZ-Aware</strong> at 600 req/s: watch 67% cross-AZ
                hops (and the hidden $0.02/GB AWS tax) drop to <strong>$0/mo</strong>.
              </li>
              <li>
                Click <strong>Crash a Server</strong> with <strong>Least Conn</strong> enabled — the dead node
                temporarily swallows traffic until health checks eject it after 4s.
              </li>
              <li>
                Toggle <strong>Noisy-neighbor slow server</strong> under Round Robin to watch one slow box overload
                while others sit half-idle.
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Telemetry + Event Log */}
      <div className={`p-4 grid grid-cols-1 lg:grid-cols-2 gap-4 border-t ${dark ? "border-slate-800 bg-[#080d1a]" : "border-slate-200 bg-slate-50/60"}`}>
        <TelemetryChart
          primarySeries={sim.history.map((h) => Math.min(100, (h.servedRps / Math.max(1, sim.config.incomingRps)) * 50))}
          primaryLabel="Served Throughput"
          primaryColor="#38bdf8"
          secondarySeries={sim.history.map((h) => Math.min(100, h.p95Ms / 10))}
          secondaryLabel="p95 Latency (×10 ms)"
          secondaryColor="#f59e0b"
          barsSeries={sim.history.map((h) => h.failedRps)}
          barsLabel="Failed req/s"
          dark={dark}
        />
        <EventLog events={sim.events} dark={dark} />
      </div>
    </div>
  );
}
