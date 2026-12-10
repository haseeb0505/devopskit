"use client";

import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Moon,
  Sun,
  Box,
  Layers,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import {
  calculateNatFlowCosts,
  createNatSimState,
  stepNatSim,
  type NatArchitecture,
  type NatSimConfig,
  type NatSimState,
} from "@/lib/simulators/natPacketFlow";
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

const PRESETS: { label: string; config: NatSimConfig }[] = [
  {
    label: "S3 Backup Leak",
    config: {
      azCount: 2,
      natMode: "managed-per-az",
      hasS3GatewayEndpoint: false,
      hasEcrInterfaceEndpoint: false,
      monthlyS3GB: 20_000,
      monthlyEcrGB: 2_000,
      monthlyInternetGB: 1_500,
      monthlyCrossAzGB: 4_000,
    },
  },
  {
    label: "Single-NAT Hairpin",
    config: {
      azCount: 3,
      natMode: "single-shared-nat",
      hasS3GatewayEndpoint: false,
      hasEcrInterfaceEndpoint: false,
      monthlyS3GB: 15_000,
      monthlyEcrGB: 3_000,
      monthlyInternetGB: 2_000,
      monthlyCrossAzGB: 8_000,
    },
  },
  {
    label: "Optimized (S3 EP + fck-nat)",
    config: {
      azCount: 2,
      natMode: "fck-nat",
      hasS3GatewayEndpoint: true,
      hasEcrInterfaceEndpoint: false,
      monthlyS3GB: 20_000,
      monthlyEcrGB: 2_000,
      monthlyInternetGB: 1_500,
      monthlyCrossAzGB: 4_000,
    },
  },
];

export default function NatGatewayPacketSimulator() {
  const [config, setConfig] = useState<NatSimConfig>(PRESETS[0].config);
  const [sim, setSim] = useState<NatSimState>(() => {
    let s = createNatSimState(PRESETS[0].config, 101);
    for (let i = 0; i < 10; i++) s = stepNatSim(s, 0.2);
    return s;
  });
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [dark, setDark] = useState(true);
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");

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
      setSim((prev) => stepNatSim(prev, 0.12 * speed));
    }, 100);
    return () => window.clearInterval(id);
  }, [running, speed]);

  // 60fps 3D/2D VPC Packet Flow Canvas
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
            cy: h * 0.56,
            scale: Math.min(w, h) * 0.115,
            yaw: camRef.current.yaw,
            pitch: camRef.current.pitch,
            mode: viewModeRef.current,
          };

          const st = simRef.current;
          const cfg = st.config;
          drawGridFloor(ctx, cam, 5, 1, isDark);

          // 3D Node coordinates
          const azA = { x: -3.2, y: 0.1, z: -1.4 };
          const azB = { x: -3.2, y: 0.1, z: 1.6 };
          const s3Ep = { x: -0.1, y: 0.1, z: -2.4 };
          const natNode = { x: -0.1, y: 0.1, z: 0.1 };
          const ecrEp = { x: -0.1, y: 0.1, z: 2.5 };
          const s3Dest = { x: 3.1, y: 0.1, z: -2.4 };
          const netDest = { x: 3.1, y: 0.1, z: 0.1 };
          const ecrDest = { x: 3.1, y: 0.1, z: 2.5 };

          // Floor links
          drawLink3D(ctx, cam, azA, natNode, "rgba(148,163,184,0.35)", 1.6);
          if (cfg.azCount > 1) {
            drawLink3D(ctx, cam, azB, natNode, "rgba(148,163,184,0.35)", 1.6);
            drawLink3D(ctx, cam, azA, azB, "rgba(249,115,22,0.45)", 1.5);
          }
          drawLink3D(
            ctx,
            cam,
            azA,
            s3Ep,
            cfg.hasS3GatewayEndpoint ? "rgba(16,185,129,0.65)" : "rgba(51,65,85,0.3)",
            cfg.hasS3GatewayEndpoint ? 2 : 1
          );
          drawLink3D(
            ctx,
            cam,
            s3Ep,
            s3Dest,
            cfg.hasS3GatewayEndpoint ? "rgba(16,185,129,0.65)" : "rgba(51,65,85,0.3)",
            cfg.hasS3GatewayEndpoint ? 2 : 1
          );
          drawLink3D(
            ctx,
            cam,
            natNode,
            s3Dest,
            !cfg.hasS3GatewayEndpoint ? "rgba(244,63,94,0.7)" : "rgba(51,65,85,0.25)",
            !cfg.hasS3GatewayEndpoint ? 2.2 : 1
          );
          drawLink3D(ctx, cam, natNode, netDest, "rgba(245,158,11,0.55)", 1.8);
          drawLink3D(
            ctx,
            cam,
            natNode,
            ecrDest,
            !cfg.hasEcrInterfaceEndpoint ? "rgba(244,63,94,0.5)" : "rgba(51,65,85,0.25)",
            1.4
          );
          drawLink3D(
            ctx,
            cam,
            azB,
            ecrEp,
            cfg.hasEcrInterfaceEndpoint ? "rgba(56,189,248,0.6)" : "rgba(51,65,85,0.25)",
            1.6
          );
          drawLink3D(
            ctx,
            cam,
            ecrEp,
            ecrDest,
            cfg.hasEcrInterfaceEndpoint ? "rgba(56,189,248,0.6)" : "rgba(51,65,85,0.25)",
            1.6
          );

          // 3D Towers
          drawPrism(ctx, cam, azA.x, azA.z, 1.0, 1.0, 1.1, {
            top: "#60a5fa",
            left: "#1d4ed8",
            right: "#2563eb",
            stroke: "rgba(255,255,255,0.2)",
          });
          drawPrism(ctx, cam, azB.x, azB.z, 1.0, 1.0, cfg.azCount > 1 ? 1.1 : 0.35, {
            top: cfg.azCount > 1 ? "#818cf8" : "#334155",
            left: cfg.azCount > 1 ? "#4338ca" : "#1e293b",
            right: cfg.azCount > 1 ? "#4f46e5" : "#0f172a",
            stroke: "rgba(255,255,255,0.18)",
          });

          // S3 Gateway Endpoint Tower
          drawPrism(ctx, cam, s3Ep.x, s3Ep.z, 1.0, 0.9, cfg.hasS3GatewayEndpoint ? 1.3 : 0.35, {
            top: cfg.hasS3GatewayEndpoint ? "#34d399" : "#334155",
            left: cfg.hasS3GatewayEndpoint ? "#047857" : "#1e293b",
            right: cfg.hasS3GatewayEndpoint ? "#059669" : "#0f172a",
            glow: cfg.hasS3GatewayEndpoint ? "rgba(16,185,129,0.55)" : undefined,
          });

          // NAT Gateway / fck-nat Tower
          const isFck = cfg.natMode === "fck-nat";
          const isLeaking = !isFck && (!cfg.hasS3GatewayEndpoint || !cfg.hasEcrInterfaceEndpoint);
          drawPrism(ctx, cam, natNode.x, natNode.z, 1.15, 1.15, isLeaking ? 1.85 : 1.0, {
            top: isFck ? "#22d3ee" : isLeaking ? "#fb7185" : "#f59e0b",
            left: isFck ? "#0e7490" : isLeaking ? "#be123c" : "#b45309",
            right: isFck ? "#0891b2" : isLeaking ? "#e11d48" : "#d97706",
            glow: isLeaking ? "rgba(244,63,94,0.65)" : isFck ? "rgba(34,211,238,0.45)" : undefined,
          });

          // ECR Interface Endpoint Tower
          drawPrism(ctx, cam, ecrEp.x, ecrEp.z, 0.95, 0.85, cfg.hasEcrInterfaceEndpoint ? 1.1 : 0.35, {
            top: cfg.hasEcrInterfaceEndpoint ? "#38bdf8" : "#334155",
            left: cfg.hasEcrInterfaceEndpoint ? "#0369a1" : "#1e293b",
            right: cfg.hasEcrInterfaceEndpoint ? "#0284c7" : "#0f172a",
          });

          // Destinations: S3, Internet, ECR
          drawPrism(ctx, cam, s3Dest.x, s3Dest.z, 1.0, 1.0, 1.4, {
            top: "#10b981",
            left: "#065f46",
            right: "#047857",
          });
          drawPrism(ctx, cam, netDest.x, netDest.z, 1.0, 1.0, 1.1, {
            top: "#fbbf24",
            left: "#b45309",
            right: "#d97706",
          });
          drawPrism(ctx, cam, ecrDest.x, ecrDest.z, 1.0, 1.0, 1.0, {
            top: "#38bdf8",
            left: "#0369a1",
            right: "#0284c7",
          });

          // Animated 3D packets using animTime so Pause & 0.5x/2x/4x control motion smoothly
          const drawStream = (
            from: { x: number; z: number },
            mid: { x: number; z: number },
            to: { x: number; z: number },
            count: number,
            color: string,
            phaseOffset: number
          ) => {
            for (let i = 0; i < count; i++) {
              const p = (animTime * 0.55 + phaseOffset + i / count) % 1;
              const seg = p < 0.5 ? p * 2 : (p - 0.5) * 2;
              const a = p < 0.5 ? from : mid;
              const b = p < 0.5 ? mid : to;
              const x = a.x + (b.x - a.x) * seg;
              const z = a.z + (b.z - a.z) * seg;
              drawGlowingOrb(ctx, cam, { x, y: 0.25 + Math.sin(seg * Math.PI) * 0.22, z }, 3.8, color);
            }
          };

          // S3 traffic stream
          if (cfg.monthlyS3GB > 0) {
            const s3Color = cfg.hasS3GatewayEndpoint ? "#34d399" : isFck ? "#22d3ee" : "#fb7185";
            const s3Mid = cfg.hasS3GatewayEndpoint ? s3Ep : natNode;
            drawStream(azA, s3Mid, s3Dest, 5, s3Color, 0.1);
          }
          // Internet stream
          if (cfg.monthlyInternetGB > 0) {
            drawStream(azA, natNode, netDest, 3, isFck ? "#22d3ee" : "#fbbf24", 0.35);
          }
          // ECR stream
          if (cfg.monthlyEcrGB > 0) {
            const ecrMid = cfg.hasEcrInterfaceEndpoint ? ecrEp : natNode;
            const ecrColor = cfg.hasEcrInterfaceEndpoint ? "#38bdf8" : isFck ? "#22d3ee" : "#fb7185";
            drawStream(cfg.azCount > 1 ? azB : azA, ecrMid, ecrDest, 3, ecrColor, 0.6);
          }
          // Cross-AZ stream
          if (cfg.azCount > 1 && cfg.monthlyCrossAzGB > 0) {
            for (let i = 0; i < 3; i++) {
              const p = (animTime * 0.7 + i / 3) % 1;
              const z = azA.z + (azB.z - azA.z) * p;
              drawGlowingOrb(ctx, cam, { x: azA.x, y: 0.3 + Math.sin(p * Math.PI) * 0.2, z }, 3.4, "#f97316");
            }
          }

          // Floating Label Pills
          drawLabelPill(ctx, cam, { x: azA.x, y: 1.35, z: azA.z }, "Private AZ-a", "EC2 / EKS", isDark);
          if (cfg.azCount > 1) {
            drawLabelPill(ctx, cam, { x: azB.x, y: 1.35, z: azB.z }, "Private AZ-b", "$0.02/GB cross-AZ", isDark);
          }
          drawLabelPill(
            ctx,
            cam,
            { x: s3Ep.x, y: 1.55, z: s3Ep.z },
            "S3 Gateway EP",
            cfg.hasS3GatewayEndpoint ? "$0.00/GB (ACTIVE)" : "DISABLED",
            isDark
          );
          drawLabelPill(
            ctx,
            cam,
            { x: natNode.x, y: isLeaking ? 2.1 : 1.3, z: natNode.z },
            isFck ? "fck-nat EC2" : "AWS NAT Gateway",
            isFck ? "$3.50/mo · $0/GB" : "$32.85/mo + $0.045/GB",
            isDark
          );
          drawLabelPill(ctx, cam, { x: s3Dest.x, y: 1.65, z: s3Dest.z }, "Amazon S3", `${(cfg.monthlyS3GB / 1000).toFixed(0)} TB/mo`, isDark);
          drawLabelPill(ctx, cam, { x: netDest.x, y: 1.35, z: netDest.z }, "Internet", `${(cfg.monthlyInternetGB / 1000).toFixed(1)} TB/mo`, isDark);
          drawLabelPill(ctx, cam, { x: ecrDest.x, y: 1.25, z: ecrDest.z }, "Amazon ECR", `${(cfg.monthlyEcrGB / 1000).toFixed(1)} TB/mo`, isDark);
        }
      }
      rafId = window.requestAnimationFrame(render);
    };
    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const updateConfig = (next: NatSimConfig, reset = false, eventKind?: "info" | "warn" | "error" | "success", eventText?: string) => {
    setConfig(next);
    if (reset) {
      let s = createNatSimState(next, 101);
      for (let i = 0; i < 6; i++) s = stepNatSim(s, 0.2);
      setSim(s);
    } else {
      setSim((prev) => {
        const events = eventText
          ? [{ id: prev.nextEventId, timeSec: prev.timeSec, kind: eventKind ?? "info", text: eventText }, ...prev.events].slice(0, 14)
          : prev.events;
        return { ...prev, config: next, events, nextEventId: prev.nextEventId + (eventText ? 1 : 0) };
      });
    }
  };

  const costs = calculateNatFlowCosts(config);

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
              setSim((s) => stepNatSim(s, 0.25));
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
                {viewMode === "3d" ? "drag to turn · double-click to reset" : "top-down 2D view"} · day {sim.timeSec.toFixed(1)}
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
                <div className={`text-lg font-extrabold font-mono ${dark ? "text-white" : "text-slate-900"}`}>
                  ${costs.totalMonthly.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400">Monthly VPC bill</div>
              </div>
              <div className="p-3">
                <div className={`text-lg font-extrabold font-mono ${costs.monthlyWaste > 50 ? "text-rose-400" : "text-emerald-400"}`}>
                  ${costs.monthlyWaste.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400">Avoidable waste/mo</div>
              </div>
              <div className="p-3">
                <div className="text-lg font-extrabold font-mono text-amber-400">
                  ${costs.natProcessingMonthly.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400">NAT $0.045/GB fee</div>
              </div>
              <div className="p-3">
                <div className="text-lg font-extrabold font-mono text-orange-400">
                  ${costs.crossAzMonthly.toFixed(0)}
                </div>
                <div className="text-[11px] text-slate-400">Cross-AZ $0.02/GB</div>
              </div>
              <div className="p-3">
                <div className="text-lg font-extrabold font-mono text-sky-400">
                  ${Math.round(sim.burnedDollars).toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400">Burned so far</div>
              </div>
            </div>
          </div>

          <TelemetryChart
            primarySeries={sim.totalCostHistory}
            primaryLabel="Monthly VPC bill ($)"
            primaryColor="#38bdf8"
            secondarySeries={sim.wasteHistory}
            secondaryLabel="Avoidable waste ($/mo)"
            secondaryColor="#f59e0b"
            barsSeries={sim.leakPacketsHistory}
            barsLabel="Leaking NAT packets"
            dark={dark}
          />

          <EventLog events={sim.events} dark={dark} />
        </div>

        {/* RIGHT 4 COLS */}
        <div className="lg:col-span-4 space-y-4">
          <div className={`rounded-xl border p-4 space-y-4 text-xs ${dark ? "bg-[#0d1526] border-slate-800" : "bg-white border-slate-200"}`}>
            <div>
              <span className={`block mb-1.5 font-medium ${dark ? "text-slate-300" : "text-slate-700"}`}>NAT Architecture</span>
              <div className={`grid grid-cols-3 rounded-lg p-0.5 border ${dark ? "bg-slate-900 border-slate-700" : "bg-slate-100 border-slate-200"}`}>
                {(
                  [
                    { id: "managed-per-az", label: "NAT/AZ" },
                    { id: "single-shared-nat", label: "1 Shared" },
                    { id: "fck-nat", label: "fck-nat" },
                  ] as { id: NatArchitecture; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      updateConfig(
                        { ...config, natMode: m.id },
                        false,
                        m.id === "fck-nat" ? "success" : "warn",
                        m.id === "fck-nat"
                          ? "Switched to fck-nat EC2 — $0.045/GB NAT processing fee eliminated"
                          : m.id === "single-shared-nat"
                            ? "Switched to 1 Shared NAT — cross-AZ hairpinning ($0.02/GB) now active"
                            : "Switched to 1 Managed NAT Gateway per AZ ($32.85/mo each)"
                      )
                    }
                    className={`py-1.5 rounded-md font-semibold cursor-pointer ${
                      config.natMode === m.id ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className={dark ? "text-slate-300" : "text-slate-700"}>S3 Backups / Reads</span>
                <span className="font-mono text-sky-400 font-semibold">{(config.monthlyS3GB / 1000).toFixed(0)} TB/mo</span>
              </div>
              <input
                type="range"
                min={1000}
                max={100000}
                step={1000}
                value={config.monthlyS3GB}
                onChange={(e) => updateConfig({ ...config, monthlyS3GB: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className={dark ? "text-slate-300" : "text-slate-700"}>ECR Container Pulls</span>
                <span className="font-mono text-sky-400 font-semibold">{(config.monthlyEcrGB / 1000).toFixed(1)} TB/mo</span>
              </div>
              <input
                type="range"
                min={0}
                max={20000}
                step={500}
                value={config.monthlyEcrGB}
                onChange={(e) => updateConfig({ ...config, monthlyEcrGB: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className={dark ? "text-slate-300" : "text-slate-700"}>Public Internet APIs</span>
                <span className="font-mono text-sky-400 font-semibold">{(config.monthlyInternetGB / 1000).toFixed(1)} TB/mo</span>
              </div>
              <input
                type="range"
                min={0}
                max={20000}
                step={500}
                value={config.monthlyInternetGB}
                onChange={(e) => updateConfig({ ...config, monthlyInternetGB: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <div className="space-y-2">
              <label className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer ${dark ? "border-slate-700 bg-slate-900/70" : "border-slate-200 bg-slate-50"}`}>
                <span className="font-medium">ECR Interface Endpoint</span>
                <input
                  type="checkbox"
                  checked={config.hasEcrInterfaceEndpoint}
                  onChange={(e) =>
                    updateConfig(
                      { ...config, hasEcrInterfaceEndpoint: e.target.checked },
                      false,
                      "info",
                      e.target.checked ? "Enabled ECR Interface Endpoint ($0.01/GB)" : "Disabled ECR Interface Endpoint"
                    )
                  }
                  className="accent-blue-500 h-4 w-4"
                />
              </label>

              <div>
                <span className={`block mb-1 font-medium ${dark ? "text-slate-300" : "text-slate-700"}`}>Availability Zones</span>
                <div className={`grid grid-cols-3 rounded-lg p-0.5 border ${dark ? "bg-slate-900 border-slate-700" : "bg-slate-100 border-slate-200"}`}>
                  {([1, 2, 3] as const).map((az) => (
                    <button
                      key={az}
                      type="button"
                      onClick={() => updateConfig({ ...config, azCount: az }, false, "info", `Scaled VPC to ${az} Availability Zone${az > 1 ? "s" : ""}`)}
                      className={`py-1 rounded font-mono font-semibold cursor-pointer ${
                        config.azCount === az ? "bg-blue-600 text-white" : "text-slate-400"
                      }`}
                    >
                      {az} AZ
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Primary Chaos / Fix Action Row */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/70">
              <button
                type="button"
                onClick={() =>
                  updateConfig(
                    { ...config, hasS3GatewayEndpoint: !config.hasS3GatewayEndpoint },
                    false,
                    config.hasS3GatewayEndpoint ? "error" : "success",
                    config.hasS3GatewayEndpoint
                      ? `Deleted S3 Gateway Endpoint — ${(config.monthlyS3GB / 1000).toFixed(0)} TB/mo now leaking through NAT ($${Math.round(config.monthlyS3GB * 0.045)}/mo)`
                      : `Added S3 Gateway Endpoint ($0/GB) — saved $${Math.round(config.monthlyS3GB * 0.045)}/mo instantly`
                  )
                }
                className={`col-span-2 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  config.hasS3GatewayEndpoint
                    ? "bg-rose-600 hover:bg-rose-500 text-white"
                    : "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                }`}
              >
                {config.hasS3GatewayEndpoint ? (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" /> Delete S3 Endpoint
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" /> Add S3 Endpoint ($0)
                  </>
                )}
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
            <h3 className={`font-bold text-xs ${dark ? "text-white" : "text-slate-900"}`}>Try this</h3>
            <ul className="space-y-2 list-disc pl-4 leading-relaxed">
              <li>
                Click <strong className="text-emerald-400">Add S3 Endpoint ($0)</strong> — watch the glowing red NAT
                packets instantly re-route over the green S3 Gateway tower and drop your bill by $900/mo.
              </li>
              <li>
                Switch NAT Architecture to <strong className={dark ? "text-white" : "text-slate-900"}>1 Shared</strong> on
                3 AZs — cross-AZ hairpinning ($0.02/GB) makes the bill higher than 3 NATs.
              </li>
              <li>
                Switch to <strong className="text-cyan-400">fck-nat</strong> to drop the $0.045/GB processing fee to $0.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
