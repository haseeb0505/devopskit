"use client";

import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Trash2,
  Zap,
  Sun,
  Moon,
  Box,
  Layers,
  Flame,
} from "lucide-react";
import {
  CLOUD_ORIGINS,
  DEFAULT_CDN_EGRESS_CONFIG,
  createCdnEgressState,
  stepCdnEgressSim,
  purgeEdgeCache,
  triggerViralSpike,
  type CdnEgressConfig,
  type CdnEgressSimState,
  type CloudOriginId,
  type DeliveryMode,
} from "@/lib/simulators/cdnEgressFlow";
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

export default function CdnEgressFlowSimulator() {
  const [sim, setSim] = useState<CdnEgressSimState>(() =>
    createCdnEgressState(DEFAULT_CDN_EGRESS_CONFIG)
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
  const cameraRef = useRef({ yaw: 0.65, pitch: 0.56 });
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  useEffect(() => {
    if (!running) return;
    const ms = Math.max(120, Math.round(700 / speed));
    const id = window.setInterval(() => {
      setSim((prev) => stepCdnEgressSim(prev, 1));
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
          const isDirect = s.config.mode === "direct-origin";
          const isR2 = s.config.mode === "r2-zero-egress" || s.config.origin === "cloudflare-r2";
          const hitFrac = s.currentHitRatePct / 100;

          const cam: IsoCamera = {
            cx: w * 0.5,
            cy: h * 0.56,
            scale: Math.min(w, h) * 0.088,
            yaw: cameraRef.current.yaw,
            pitch: cameraRef.current.pitch,
            mode: viewMode,
          };

          drawGridFloor(ctx, cam, 5, 1, dark);

          const originPos = { x: -3.5, y: 0.5, z: 0 };
          const popCoords = [
            { x: 0, y: 0.45, z: -1.8, label: "US-Edge" },
            { x: 0, y: 0.45, z: 0, label: "EU-Edge" },
            { x: 0, y: 0.45, z: 1.8, label: "AP-Edge" },
          ];
          const usersPos = { x: 3.5, y: 0.5, z: 0 };

          // Links
          if (isDirect) {
            drawLink3D(ctx, cam, originPos, usersPos, "rgba(244,63,94,0.75)", 3);
          } else {
            for (const pop of popCoords) {
              drawLink3D(
                ctx,
                cam,
                originPos,
                pop,
                isR2
                  ? "rgba(52,211,153,0.45)"
                  : hitFrac < 0.5
                    ? "rgba(244,63,94,0.75)"
                    : "rgba(245,158,11,0.45)",
                hitFrac < 0.5 ? 2.6 : 1.5
              );
              drawLink3D(
                ctx,
                cam,
                pop,
                usersPos,
                isR2 ? "rgba(52,211,153,0.7)" : "rgba(56,189,248,0.65)",
                2.2
              );
            }
          }

          // 1. Origin Storage Prism
          const originHot = isDirect || (!isR2 && hitFrac < 0.5);
          drawPrism(ctx, cam, -3.5, 0, 1.55, 1.55, originHot ? 1.9 : 1.3, {
            top: isR2 ? "#34d399" : originHot ? "#fb7185" : "#fbbf24",
            left: isR2 ? "#059669" : originHot ? "#e11d48" : "#d97706",
            right: isR2 ? "#047857" : originHot ? "#9f1239" : "#b45309",
            glow: originHot ? "rgba(244,63,94,0.5)" : isR2 ? "rgba(16,185,129,0.45)" : undefined,
          });

          // 2. Global Edge CDN PoPs (dimmed when Direct Origin)
          for (const pop of popCoords) {
            const hPop = isDirect ? 0.2 : 0.35 + hitFrac * 1.45;
            drawPrism(ctx, cam, pop.x, pop.z, 1.15, 1.15, hPop, {
              top: isDirect ? "#334155" : isR2 ? "#10b981" : "#38bdf8",
              left: isDirect ? "#1e293b" : isR2 ? "#059669" : "#0284c7",
              right: isDirect ? "#0f172a" : isR2 ? "#047857" : "#0369a1",
              glow: !isDirect && hitFrac > 0.7 ? "rgba(56,189,248,0.35)" : undefined,
            });
          }

          // 3. Global Users Prism
          drawPrism(ctx, cam, 3.5, 0, 1.45, 1.45, 1.15, {
            top: "#818cf8",
            left: "#4f46e5",
            right: "#3730a3",
          });

          // Animated bandwidth orbs
          const orbCount = Math.min(12, Math.max(4, Math.round((s.config.monthlyBandwidthTb / 15) * (s.spikeTicksRemaining > 0 ? 1.8 : 1))));
          for (let i = 0; i < orbCount; i++) {
            const phase = (animTimeSec * 0.65 + i / orbCount) % 1;
            if (isDirect) {
              const x = originPos.x + (usersPos.x - originPos.x) * phase;
              drawGlowingOrb(ctx, cam, { x, y: 0.8 + Math.sin(phase * Math.PI) * 0.45, z: 0 }, 5, "#fb7185");
            } else {
              const pop = popCoords[i % popCoords.length];
              // Edge-to-user fast traffic
              const ex = pop.x + (usersPos.x - pop.x) * phase;
              const ez = pop.z + (usersPos.z - pop.z) * phase;
              drawGlowingOrb(
                ctx,
                cam,
                { x: ex, y: 0.75 + Math.sin(phase * Math.PI) * 0.25, z: ez },
                4.4,
                isR2 ? "#34d399" : "#38bdf8"
              );

              // Origin-to-edge miss fill traffic (proportional to miss rate)
              const missRatio = 1 - hitFrac;
              if (i / orbCount < Math.max(0.12, missRatio)) {
                const ox = originPos.x + (pop.x - originPos.x) * phase;
                const oz = originPos.z + (pop.z - originPos.z) * phase;
                drawGlowingOrb(
                  ctx,
                  cam,
                  { x: ox, y: 0.75 + Math.sin(phase * Math.PI) * 0.25, z: oz },
                  4.2,
                  isR2 ? "#34d399" : "#fb7185"
                );
              }
            }
          }

          // Labels
          drawLabelPill(
            ctx,
            cam,
            { x: -3.5, y: originHot ? 2.25 : 1.7, z: 0 },
            isR2 ? "Cloudflare R2" : CLOUD_ORIGINS[s.config.origin].name,
            `${s.originEgressTb.toFixed(1)} TB/mo origin egress`,
            dark
          );
          drawLabelPill(
            ctx,
            cam,
            { x: 0, y: isDirect ? 0.8 : 0.75 + hitFrac * 1.45, z: -1.8 },
            isDirect ? "CDN Bypassed" : "Edge CDN PoPs",
            isDirect ? "0% offloaded" : `${Math.round(s.currentHitRatePct)}% cache hit`,
            dark
          );
          drawLabelPill(
            ctx,
            cam,
            { x: 3.5, y: 1.55, z: 0 },
            "Global Users",
            `${s.blendedLatencyMs} ms p50`,
            dark
          );
        }
      }
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [viewMode, dark]);

  const updateConfig = (patch: Partial<CdnEgressConfig>) => {
    setSim((prev) => createCdnEgressState({ ...prev.config, ...patch }));
  };

  const applyPreset = (preset: "direct-leak" | "cdn-shield" | "r2-zero") => {
    if (preset === "direct-leak") {
      setSim(
        createCdnEgressState({
          origin: "aws-s3",
          mode: "direct-origin",
          monthlyBandwidthTb: 50,
          targetHitRatePct: 0,
          originShield: false,
        })
      );
    } else if (preset === "cdn-shield") {
      setSim(
        createCdnEgressState({
          origin: "aws-s3",
          mode: "cdn-edge",
          monthlyBandwidthTb: 50,
          targetHitRatePct: 88,
          originShield: true,
        })
      );
    } else {
      setSim(
        createCdnEgressState({
          origin: "cloudflare-r2",
          mode: "r2-zero-egress",
          monthlyBandwidthTb: 50,
          targetHitRatePct: 90,
          originShield: true,
        })
      );
    }
  };

  const flash = (key: string) => {
    setActionFlash(key);
    window.setTimeout(() => setActionFlash(null), 650);
  };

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
            onClick={() => applyPreset("direct-leak")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
              dark
                ? "border-rose-500/40 bg-rose-950/40 text-rose-300 hover:border-rose-400"
                : "border-rose-200 bg-rose-50 text-rose-700 hover:border-rose-400"
            }`}
          >
            Direct S3 Leak ($4.6k/mo)
          </button>
          <button
            type="button"
            onClick={() => applyPreset("cdn-shield")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
              dark
                ? "border-slate-700 bg-slate-900/70 text-slate-200 hover:border-sky-500"
                : "border-slate-300 bg-white text-slate-700 hover:border-sky-500"
            }`}
          >
            CDN + Origin Shield
          </button>
          <button
            type="button"
            onClick={() => applyPreset("r2-zero")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
              dark
                ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-300 hover:border-emerald-400"
                : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-400"
            }`}
          >
            Cloudflare R2 ($0 Egress)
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
            onClick={() => setSim((prev) => stepCdnEgressSim(prev, 1))}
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
            onClick={() => setSim(createCdnEgressState(sim.config))}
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
                cameraRef.current = { yaw: 0.65, pitch: 0.56 };
              }}
            />
          </div>

          {/* Integrated 5-Column KPI Bar */}
          <div
            className={`grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x border-t ${
              dark ? "bg-[#0d1526] border-slate-800 divide-slate-800" : "bg-slate-50 border-slate-200 divide-slate-200"
            }`}
          >
            <div className="p-3">
              <div className="text-[10px] font-mono uppercase text-slate-500">Edge Hit Rate</div>
              <div className="text-lg font-extrabold font-mono tabular-nums text-sky-400">
                {Math.round(sim.currentHitRatePct)}%
              </div>
            </div>
            <div className="p-3">
              <div className="text-[10px] font-mono uppercase text-slate-500">Origin Egress</div>
              <div className="text-lg font-extrabold font-mono tabular-nums text-amber-400">
                {sim.originEgressTb.toFixed(1)} TB
              </div>
            </div>
            <div className="p-3">
              <div className="text-[10px] font-mono uppercase text-slate-500">Monthly Bill</div>
              <div className="text-lg font-extrabold font-mono tabular-nums">
                ${Math.round(sim.monthlyBill).toLocaleString()}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[10px] font-mono uppercase text-slate-500">Saved vs Origin</div>
              <div className="text-lg font-extrabold font-mono tabular-nums text-emerald-400">
                ${Math.max(0, Math.round(sim.monthlySavings)).toLocaleString()}
              </div>
            </div>
            <div className="p-3 col-span-2 sm:col-span-1">
              <div className="text-[10px] font-mono uppercase text-slate-500">User Latency</div>
              <div className="text-lg font-extrabold font-mono tabular-nums text-indigo-400">
                {sim.blendedLatencyMs} ms
              </div>
            </div>
          </div>
        </div>

        {/* Right Controls */}
        <div className={`lg:col-span-4 p-4 space-y-5 ${dark ? "bg-[#0b1222]" : "bg-white"}`}>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400">Delivery Architecture</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "direct-origin", label: "Direct Origin" },
                  { id: "cdn-edge", label: "Edge CDN" },
                  { id: "r2-zero-egress", label: "R2 ($0)" },
                ] as { id: DeliveryMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    updateConfig({
                      mode: m.id,
                      origin: m.id === "r2-zero-egress" ? "cloudflare-r2" : sim.config.origin === "cloudflare-r2" ? "aws-s3" : sim.config.origin,
                    })
                  }
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                    sim.config.mode === m.id
                      ? "bg-blue-600 border-blue-500 text-white"
                      : dark
                        ? "border-slate-700 bg-slate-900 text-slate-300"
                        : "border-slate-300 bg-slate-50 text-slate-700"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400">Cloud Origin Provider</label>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(CLOUD_ORIGINS) as CloudOriginId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    updateConfig({
                      origin: id,
                      mode: id === "cloudflare-r2" ? "r2-zero-egress" : sim.config.mode === "r2-zero-egress" ? "cdn-edge" : sim.config.mode,
                    })
                  }
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                    sim.config.origin === id
                      ? "bg-indigo-600 border-indigo-500 text-white"
                      : dark
                        ? "border-slate-700 bg-slate-900 text-slate-300"
                        : "border-slate-300 bg-slate-50 text-slate-700"
                  }`}
                >
                  {CLOUD_ORIGINS[id].name} (${CLOUD_ORIGINS[id].egressPerGb}/GB)
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3.5">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-400">Monthly Bandwidth</span>
                <span className="font-mono font-semibold text-sky-400">
                  {sim.config.monthlyBandwidthTb} TB/mo
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={250}
                step={5}
                value={sim.config.monthlyBandwidthTb}
                onChange={(e) => updateConfig({ monthlyBandwidthTb: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-400">Target Edge Cache Hit Rate</span>
                <span className="font-mono font-semibold text-sky-400">
                  {sim.config.targetHitRatePct}%
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={98}
                step={2}
                disabled={sim.config.mode === "direct-origin"}
                value={sim.config.targetHitRatePct}
                onChange={(e) => updateConfig({ targetHitRatePct: Number(e.target.value) })}
                className="w-full accent-blue-500 disabled:opacity-40"
              />
            </div>

            <label className="flex items-center justify-between text-xs cursor-pointer pt-1">
              <span className="text-slate-400">Origin Shield (cuts origin fills 45%)</span>
              <input
                type="checkbox"
                checked={sim.config.originShield}
                disabled={sim.config.mode === "direct-origin"}
                onChange={(e) => updateConfig({ originShield: e.target.checked })}
                className="h-4 w-4 accent-blue-600"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setSim((prev) => stepCdnEgressSim(purgeEdgeCache(prev), 1));
                flash("purge");
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-all ${
                actionFlash === "purge"
                  ? "bg-rose-500 text-white border-rose-400 scale-[0.98]"
                  : "bg-rose-600/90 hover:bg-rose-500 text-white border-rose-500"
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" /> Purge Cache
            </button>
            <button
              type="button"
              onClick={() => {
                setSim((prev) => stepCdnEgressSim(triggerViralSpike(prev), 1));
                flash("spike");
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-all ${
                actionFlash === "spike"
                  ? "bg-sky-400 text-slate-950 border-sky-300 scale-[0.98]"
                  : "bg-blue-600 hover:bg-blue-500 text-white border-blue-500"
              }`}
            >
              <Zap className="h-3.5 w-3.5" /> Viral Spike ×4
            </button>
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
                Click <strong>Purge Cache</strong> during CDN mode and watch the <strong>origin stampede</strong>
                temporarily spike AWS S3 egress and user latency.
              </li>
              <li>
                Switch from <strong>Direct S3 Leak</strong> to <strong>Cloudflare R2 ($0 Egress)</strong> to see a
                $4,600/mo bill drop to ~$36/mo.
              </li>
              <li>
                Fire <strong>Viral Spike ×4</strong> under both Direct Origin and R2 to compare surprise-bill risk.
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Telemetry + Event Log */}
      <div className={`p-4 grid grid-cols-1 lg:grid-cols-2 gap-4 border-t ${dark ? "border-slate-800 bg-[#080d1a]" : "border-slate-200 bg-slate-50/60"}`}>
        <TelemetryChart
          primarySeries={sim.history.map((h) => h.hitRatePct)}
          primaryLabel="Edge Hit Rate %"
          primaryColor="#38bdf8"
          secondarySeries={sim.history.map((h) => Math.min(100, h.monthlyBill / 100))}
          secondaryLabel="Monthly Bill ($100s)"
          secondaryColor="#f59e0b"
          barsSeries={sim.history.map((h) => h.originMissTb)}
          barsLabel="Origin Egress (TB)"
          dark={dark}
        />
        <EventLog events={sim.events} dark={dark} />
      </div>
    </div>
  );
}
