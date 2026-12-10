"use client";

import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Flame,
  RefreshCw,
  Sun,
  Moon,
  Box,
  Layers,
  Zap,
} from "lucide-react";
import {
  CACHE_PROVIDERS,
  DEFAULT_PROMPT_CACHE_CONFIG,
  createPromptCacheState,
  stepPromptCacheSim,
  invalidatePrefix,
  triggerPromptBurst,
  type CacheProviderId,
  type PromptCacheConfig,
  type PromptCacheSimState,
} from "@/lib/simulators/promptCachingPrefix";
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

export default function PromptCachingSimulator() {
  const [sim, setSim] = useState<PromptCacheSimState>(() =>
    createPromptCacheState(DEFAULT_PROMPT_CACHE_CONFIG)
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
  const cameraRef = useRef({ yaw: 0.66, pitch: 0.56 });
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  // Simulation tick loop
  useEffect(() => {
    if (!running) return;
    const ms = Math.max(120, Math.round(700 / speed));
    const id = window.setInterval(() => {
      setSim((prev) => stepPromptCacheSim(prev, 1));
    }, ms);
    return () => window.clearInterval(id);
  }, [running, speed]);

  // 3D/2D Isometric Canvas render loop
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

          // Background
          ctx.fillStyle = dark ? "#070c18" : "#f8fafc";
          ctx.fillRect(0, 0, w, h);

          const s = simRef.current;
          const spec = CACHE_PROVIDERS[s.config.provider];
          const cam: IsoCamera = {
            cx: w * 0.5,
            cy: h * 0.56,
            scale: Math.min(w, h) * 0.088,
            yaw: cameraRef.current.yaw,
            pitch: cameraRef.current.pitch,
            mode: viewMode,
          };

          drawGridFloor(ctx, cam, 5, 1, dark);

          const clientPos = { x: -3.4, y: 0.45, z: 0 };
          const cachePos = { x: 0, y: 0.45, z: 0 };
          const fastPathPos = { x: 3.4, y: 0.45, z: -1.4 };
          const prefillPos = { x: 3.4, y: 0.45, z: 1.5 };

          // Links
          drawLink3D(ctx, cam, clientPos, cachePos, dark ? "rgba(56,189,248,0.4)" : "rgba(2,132,199,0.45)", 2);
          drawLink3D(
            ctx,
            cam,
            cachePos,
            fastPathPos,
            s.cacheWarm && s.config.prefixOrder === "stable-first"
              ? "rgba(52,211,153,0.75)"
              : "rgba(100,116,139,0.25)",
            s.cacheWarm && s.config.prefixOrder === "stable-first" ? 2.6 : 1.3
          );
          drawLink3D(
            ctx,
            cam,
            cachePos,
            prefillPos,
            s.config.prefixOrder === "dynamic-first" || !s.cacheWarm
              ? "rgba(244,63,94,0.7)"
              : "rgba(245,158,11,0.3)",
            s.config.prefixOrder === "dynamic-first" ? 2.6 : 1.4
          );

          // 1. API Clients Prism
          drawPrism(ctx, cam, -3.4, 0, 1.35, 1.35, 1.1, {
            top: "#38bdf8",
            left: "#0284c7",
            right: "#0369a1",
            stroke: dark ? "rgba(186,230,253,0.4)" : "rgba(12,74,110,0.3)",
          });

          // 2. KV Prefix Cache Vault Prism (height tracks TTL remaining)
          const ttlFrac = s.config.ttlSec > 0 ? s.ttlRemainingSec / s.config.ttlSec : 0;
          const isBug = s.config.prefixOrder === "dynamic-first";
          const vaultHeight = isBug ? 0.35 : 0.45 + ttlFrac * 1.9;
          const vaultColors = isBug
            ? {
                top: "#fb7185",
                left: "#e11d48",
                right: "#9f1239",
                glow: "rgba(244,63,94,0.5)",
              }
            : s.cacheWarm
              ? {
                  top: "#34d399",
                  left: "#059669",
                  right: "#047857",
                  glow: "rgba(16,185,129,0.45)",
                }
              : {
                  top: "#fbbf24",
                  left: "#d97706",
                  right: "#b45309",
                };

          // Base pedestal for cache vault
          drawPrism(ctx, cam, 0, 0, 1.9, 1.9, 0.22, {
            top: dark ? "#1e293b" : "#cbd5e1",
            left: dark ? "#0f172a" : "#94a3b8",
            right: dark ? "#0b1120" : "#64748b",
          });
          drawPrism(ctx, cam, 0, 0, 1.45, 1.45, vaultHeight, vaultColors, 0.22);

          // 3. Cached Decode Fast-Path Prism (top right)
          drawPrism(ctx, cam, 3.4, -1.4, 1.4, 1.3, 1.25, {
            top: "#10b981",
            left: "#059669",
            right: "#065f46",
            glow: s.lastOutcome === "hit" ? "rgba(16,185,129,0.5)" : undefined,
          });

          // 4. Full Prefill Compute Prism (bottom right)
          drawPrism(ctx, cam, 3.4, 1.5, 1.4, 1.3, isBug ? 1.85 : 0.95, {
            top: isBug ? "#f43f5e" : "#f59e0b",
            left: isBug ? "#be123c" : "#d97706",
            right: isBug ? "#881337" : "#92400e",
            glow: isBug ? "rgba(244,63,94,0.5)" : undefined,
          });

          // Animated prompt orbs
          const orbCount = Math.min(10, Math.max(3, Math.round((s.config.requestsPerMin / 12) * (s.burstTicksRemaining > 0 ? 1.8 : 1))));
          for (let i = 0; i < orbCount; i++) {
            const phase = (animTimeSec * 0.72 + i / orbCount) % 1;
            if (phase < 0.48) {
              const t = phase / 0.48;
              const x = clientPos.x + (cachePos.x - clientPos.x) * t;
              drawGlowingOrb(ctx, cam, { x, y: 0.65 + Math.sin(t * Math.PI) * 0.25, z: 0 }, 4.5, "#38bdf8");
            } else {
              const t = (phase - 0.48) / 0.52;
              const hit = s.cacheWarm && !isBug;
              const target = hit ? fastPathPos : prefillPos;
              const x = cachePos.x + (target.x - cachePos.x) * t;
              const z = cachePos.z + (target.z - cachePos.z) * t;
              const orbColor = hit ? "#34d399" : isBug ? "#fb7185" : "#fbbf24";
              drawGlowingOrb(ctx, cam, { x, y: 0.65 + Math.sin(t * Math.PI) * 0.3, z }, 4.5, orbColor);
            }
          }

          // Labels
          drawLabelPill(
            ctx,
            cam,
            { x: -3.4, y: 1.5, z: 0 },
            "Agent Requests",
            `${s.config.requestsPerMin} req/m · ${(s.config.prefixTokens / 1000).toFixed(0)}k prefix`,
            dark
          );
          drawLabelPill(
            ctx,
            cam,
            { x: 0, y: 0.45 + vaultHeight + 0.3, z: 0 },
            isBug ? "Cache Busted (0%)" : s.cacheWarm ? "KV Prefix Cache (WARM)" : "KV Cache (COLD)",
            isBug
              ? "Dynamic token at pos 0"
              : s.cacheWarm
                ? `TTL ${Math.ceil(s.ttlRemainingSec)}s · ${s.recentHitRatePct}% hit`
                : "Awaiting next write",
            dark
          );
          drawLabelPill(
            ctx,
            cam,
            { x: 3.4, y: 1.6, z: -1.4 },
            "Cached Read Path",
            `$${spec.readPer1M.toFixed(2)}/1M (-${spec.discountPct}%)`,
            dark
          );
          drawLabelPill(
            ctx,
            cam,
            { x: 3.4, y: isBug ? 2.2 : 1.3, z: 1.5 },
            "Full Prefill / Write",
            `$${spec.writePer1M.toFixed(2)}/1M`,
            dark
          );
        }
      }
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [viewMode, dark]);

  const updateConfig = (patch: Partial<PromptCacheConfig>) => {
    setSim((prev) => {
      const nextCfg = { ...prev.config, ...patch };
      return createPromptCacheState(nextCfg);
    });
  };

  const applyPreset = (name: "healthy" | "timestamp-bug" | "ttl-churn") => {
    if (name === "healthy") {
      setSim(
        createPromptCacheState({
          provider: "claude-3-7",
          prefixTokens: 20000,
          userTokens: 600,
          requestsPerMin: 45,
          prefixOrder: "stable-first",
          ttlSec: 30,
        })
      );
    } else if (name === "timestamp-bug") {
      setSim(
        createPromptCacheState({
          provider: "claude-3-7",
          prefixTokens: 20000,
          userTokens: 600,
          requestsPerMin: 45,
          prefixOrder: "dynamic-first",
          ttlSec: 30,
        })
      );
    } else {
      setSim(
        createPromptCacheState({
          provider: "claude-3-7",
          prefixTokens: 16000,
          userTokens: 800,
          requestsPerMin: 3,
          prefixOrder: "stable-first",
          ttlSec: 6,
        })
      );
    }
  };

  const flash = (key: string) => {
    setActionFlash(key);
    window.setTimeout(() => setActionFlash(null), 650);
  };

  const handleInvalidate = () => {
    setSim((prev) => stepPromptCacheSim(invalidatePrefix(prev), 1));
    flash("invalidate");
  };

  const handleBurst = () => {
    setSim((prev) => stepPromptCacheSim(triggerPromptBurst(prev), 1));
    flash("burst");
  };

  const spec = CACHE_PROVIDERS[sim.config.provider];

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
            onClick={() => applyPreset("healthy")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
              dark
                ? "border-slate-700 bg-slate-900/70 text-slate-200 hover:border-emerald-500"
                : "border-slate-300 bg-white text-slate-700 hover:border-emerald-500"
            }`}
          >
            Healthy Agent (90% Hit)
          </button>
          <button
            type="button"
            onClick={() => applyPreset("timestamp-bug")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
              dark
                ? "border-rose-500/40 bg-rose-950/40 text-rose-300 hover:border-rose-400"
                : "border-rose-200 bg-rose-50 text-rose-700 hover:border-rose-400"
            }`}
          >
            Timestamp Bug (0% Hit)
          </button>
          <button
            type="button"
            onClick={() => applyPreset("ttl-churn")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
              dark
                ? "border-amber-500/40 bg-amber-950/40 text-amber-300 hover:border-amber-400"
                : "border-amber-200 bg-amber-50 text-amber-700 hover:border-amber-400"
            }`}
          >
            Low-Traffic TTL Churn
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
            onClick={() => setSim((prev) => stepPromptCacheSim(prev, 1))}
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
            onClick={() => setSim(createPromptCacheState(sim.config))}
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

      {/* Main Split: 3D/2D Stage + Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Stage Column */}
        <div className="lg:col-span-8 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800/70">
          {/* View Toolbar */}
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

          {/* Interactive Canvas */}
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
                cameraRef.current = { yaw: 0.66, pitch: 0.56 };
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
              <div className="text-[10px] font-mono uppercase text-slate-500">Cache Hit Rate</div>
              <div
                className={`text-lg font-extrabold font-mono tabular-nums ${
                  sim.recentHitRatePct >= 75
                    ? "text-emerald-400"
                    : sim.recentHitRatePct > 0
                      ? "text-amber-400"
                      : "text-rose-400"
                }`}
              >
                {sim.recentHitRatePct}%
              </div>
            </div>
            <div className="p-3">
              <div className="text-[10px] font-mono uppercase text-slate-500">Effective $/1M</div>
              <div className="text-lg font-extrabold font-mono tabular-nums text-sky-400">
                ${sim.effectiveInputPer1M.toFixed(2)}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[10px] font-mono uppercase text-slate-500">Monthly Bill</div>
              <div className="text-lg font-extrabold font-mono tabular-nums">
                ${Math.round(sim.monthlyCachedCost).toLocaleString()}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[10px] font-mono uppercase text-slate-500">Monthly Delta</div>
              <div
                className={`text-lg font-extrabold font-mono tabular-nums ${
                  sim.monthlySavings >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {sim.monthlySavings >= 0 ? "-" : "+"}${Math.abs(Math.round(sim.monthlySavings)).toLocaleString()}
              </div>
            </div>
            <div className="p-3 col-span-2 sm:col-span-1">
              <div className="text-[10px] font-mono uppercase text-slate-500">Est. TTFT</div>
              <div className="text-lg font-extrabold font-mono tabular-nums text-indigo-400">
                {sim.ttftMs} ms
              </div>
            </div>
          </div>
        </div>

        {/* Right Controls Column */}
        <div className={`lg:col-span-4 p-4 space-y-5 ${dark ? "bg-[#0b1222]" : "bg-white"}`}>
          {/* Provider Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400">LLM Provider Rate Card</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(Object.keys(CACHE_PROVIDERS) as CacheProviderId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateConfig({ provider: id })}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                    sim.config.provider === id
                      ? "bg-blue-600 border-blue-500 text-white"
                      : dark
                        ? "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
                        : "border-slate-300 bg-slate-50 text-slate-700 hover:border-slate-400"
                  }`}
                >
                  {CACHE_PROVIDERS[id].name.split(" ")[0]}
                </button>
              ))}
            </div>
            <p className="text-[11px] font-mono text-slate-500">
              Write ${spec.writePer1M.toFixed(2)} · Read ${spec.readPer1M.toFixed(2)} (-{spec.discountPct}%)
            </p>
          </div>

          {/* Prefix Order Toggle */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400">Prompt Prefix Layout</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => updateConfig({ prefixOrder: "stable-first" })}
                className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                  sim.config.prefixOrder === "stable-first"
                    ? "bg-emerald-600 border-emerald-500 text-white"
                    : dark
                      ? "border-slate-700 bg-slate-900 text-slate-300"
                      : "border-slate-300 bg-slate-50 text-slate-700"
                }`}
              >
                Stable System First
              </button>
              <button
                type="button"
                onClick={() => updateConfig({ prefixOrder: "dynamic-first" })}
                className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                  sim.config.prefixOrder === "dynamic-first"
                    ? "bg-rose-600 border-rose-500 text-white"
                    : dark
                      ? "border-slate-700 bg-slate-900 text-slate-300"
                      : "border-slate-300 bg-slate-50 text-slate-700"
                }`}
              >
                Timestamp at Top (Bug)
              </button>
            </div>
          </div>

          {/* Sliders */}
          <div className="space-y-3.5">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-400">Cached Prefix Size</span>
                <span className="font-mono font-semibold text-sky-400">
                  {(sim.config.prefixTokens / 1000).toFixed(0)}k tokens
                </span>
              </div>
              <input
                type="range"
                min={2000}
                max={64000}
                step={2000}
                value={sim.config.prefixTokens}
                onChange={(e) => updateConfig({ prefixTokens: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-400">Traffic Rate</span>
                <span className="font-mono font-semibold text-sky-400">
                  {sim.config.requestsPerMin} req/min
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={120}
                step={2}
                value={sim.config.requestsPerMin}
                onChange={(e) => updateConfig({ requestsPerMin: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-400">Cache TTL Window (sim)</span>
                <span className="font-mono font-semibold text-sky-400">{sim.config.ttlSec}s</span>
              </div>
              <input
                type="range"
                min={5}
                max={60}
                step={5}
                value={sim.config.ttlSec}
                onChange={(e) => updateConfig({ ttlSec: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={handleInvalidate}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-all ${
                actionFlash === "invalidate"
                  ? "bg-rose-500 text-white border-rose-400 scale-[0.98]"
                  : "bg-rose-600/90 hover:bg-rose-500 text-white border-rose-500"
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Edit Prompt
            </button>
            <button
              type="button"
              onClick={handleBurst}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-all ${
                actionFlash === "burst"
                  ? "bg-sky-400 text-slate-950 border-sky-300 scale-[0.98]"
                  : "bg-blue-600 hover:bg-blue-500 text-white border-blue-500"
              }`}
            >
              <Zap className="h-3.5 w-3.5" /> Traffic Burst ×3
            </button>
          </div>

          {/* Try This Box */}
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
                Switch to <strong>Timestamp at Top (Bug)</strong>: watch hit rate drop to 0% and Claude&apos;s +25%
                write surcharge turn savings negative.
              </li>
              <li>
                Click <strong>Edit Prompt</strong> on a warm cache to see an instant KV prefix invalidation and cold
                write penalty.
              </li>
              <li>
                Try <strong>Low-Traffic TTL Churn</strong>: when requests arrive slower than TTL, the cache expires
                before reuse.
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Telemetry + Event Log */}
      <div className={`p-4 grid grid-cols-1 lg:grid-cols-2 gap-4 border-t ${dark ? "border-slate-800 bg-[#080d1a]" : "border-slate-200 bg-slate-50/60"}`}>
        <TelemetryChart
          primarySeries={sim.history.map((h) => h.hitRatePct)}
          primaryLabel="Cache Hit Rate %"
          primaryColor="#34d399"
          secondarySeries={sim.history.map((h) => h.effectivePer1M * 25)}
          secondaryLabel="Effective $/1M (scaled)"
          secondaryColor="#38bdf8"
          barsSeries={sim.history.map((h) => h.missesThisTick)}
          barsLabel="Cache Writes / Misses"
          dark={dark}
        />
        <EventLog events={sim.events} dark={dark} />
      </div>
    </div>
  );
}
