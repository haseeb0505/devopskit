"use client";

import { useEffect, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Moon,
  Sun,
  Zap,
  AlertTriangle,
  DollarSign,
  TrendingDown,
  ShieldCheck,
} from "lucide-react";
import {
  calculateNatFlowCosts,
  createNatSimState,
  stepNatSim,
  type NatArchitecture,
  type NatPacket,
  type NatSimConfig,
  type NatSimState,
} from "@/lib/simulators/natPacketFlow";

const PRESETS: { label: string; config: NatSimConfig }[] = [
  {
    label: "S3 Backup Leak ($1.2k/mo)",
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
    label: "Single-NAT Cross-AZ Trap",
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

/** Interpolate (x,y) along a 2-segment polyline: start -> mid -> end */
function sampleRoute(p: NatPacket): { x: number; y: number; color: string } {
  const startX = 115;
  const startY = p.sourceAz === 0 ? 110 : 250;

  if (p.route === "cross-az") {
    const t = p.progress;
    const x = 115 + Math.sin(t * Math.PI) * 32;
    const y = p.sourceAz === 0 ? 110 + t * 140 : 250 - t * 140;
    return { x, y, color: "#f97316" }; // orange cross-AZ tax
  }

  let midX = 335;
  let midY = 180;
  let endX = 560;
  let endY = 180;
  let color = "#f43f5e"; // rose leaking NAT

  if (p.route === "s3-endpoint") {
    midX = 335;
    midY = 75;
    endX = 560;
    endY = 75;
    color = "#10b981"; // emerald $0 free
  } else if (p.route === "ecr-endpoint") {
    midX = 335;
    midY = 285;
    endX = 560;
    endY = 285;
    color = "#38bdf8"; // sky cheap endpoint
  } else {
    // nat-gateway or fck-nat
    midX = 335;
    midY = 180;
    endX = 560;
    endY = p.kind === "s3" ? 75 : p.kind === "ecr" ? 285 : 180;
    color = p.route === "fck-nat" ? "#22d3ee" : p.kind === "internet" ? "#f59e0b" : "#f43f5e";
  }

  const t = p.progress;
  if (t < 0.5) {
    const u = t * 2;
    return { x: startX + (midX - startX) * u, y: startY + (midY - startY) * u, color };
  }
  const u = (t - 0.5) * 2;
  return { x: midX + (endX - midX) * u, y: midY + (endY - midY) * u, color };
}

export default function NatGatewayPacketSimulator() {
  const [config, setConfig] = useState<NatSimConfig>(PRESETS[0].config);
  const [sim, setSim] = useState<NatSimState>(() => {
    let s = createNatSimState(PRESETS[0].config, 101);
    for (let i = 0; i < 8; i++) s = stepNatSim(s, 0.2);
    return s;
  });
  const [running, setRunning] = useState(true);
  const [darkCanvas, setDarkCanvas] = useState(true);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSim((prev) => stepNatSim(prev, 0.1));
    }, 80);
    return () => window.clearInterval(id);
  }, [running]);

  const updateConfig = (next: NatSimConfig, reset = false) => {
    setConfig(next);
    if (reset) {
      let s = createNatSimState(next, 101);
      for (let i = 0; i < 6; i++) s = stepNatSim(s, 0.2);
      setSim(s);
    } else {
      setSim((prev) => ({ ...prev, config: next }));
    }
  };

  const costs = calculateNatFlowCosts(config);

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-slate-900 text-slate-100 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {running ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            onClick={() =>
              updateConfig({ ...config, hasS3GatewayEndpoint: !config.hasS3GatewayEndpoint })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${
              config.hasS3GatewayEndpoint
                ? "bg-rose-500 hover:bg-rose-400 text-white"
                : "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
            }`}
          >
            {config.hasS3GatewayEndpoint ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5" /> Delete S3 Endpoint (Chaos)
              </>
            ) : (
              <>
                <ShieldCheck className="h-3.5 w-3.5" /> Add S3 Gateway Endpoint ($0)
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSim(createNatSimState(config, 101))}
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
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 transition-colors cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Cost Telemetry Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-slate-500">
            <span>Monthly VPC Bill</span>
            <DollarSign className="h-3.5 w-3.5 text-slate-600" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
            ${costs.totalMonthly.toLocaleString()}
            <span className="text-xs font-normal text-slate-500">/mo</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            NAT processing: ${costs.natProcessingMonthly.toLocaleString()} • Hourly: ${costs.natHourlyMonthly}
          </div>
        </div>

        <div
          className={`p-4 rounded-2xl border shadow-xs ${
            costs.monthlyWaste > 50 ? "bg-rose-50 border-rose-200" : "bg-emerald-50 border-emerald-200"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-slate-600">
            <span>Avoidable Monthly Waste</span>
            <TrendingDown className={`h-3.5 w-3.5 ${costs.monthlyWaste > 50 ? "text-rose-600" : "text-emerald-600"}`} />
          </div>
          <div
            className={`text-2xl font-extrabold font-mono mt-1 ${
              costs.monthlyWaste > 50 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            ${costs.monthlyWaste.toLocaleString()}
            <span className="text-xs font-normal">/mo</span>
          </div>
          <div className="text-[11px] text-slate-600 mt-0.5">
            ${costs.annualWaste.toLocaleString()}/year recoverable
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="text-[11px] font-mono uppercase text-slate-500">Cross-AZ + Internet</div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
            ${(costs.crossAzMonthly + costs.internetEgressMonthly).toFixed(0)}
            <span className="text-xs font-normal text-slate-500">/mo</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Cross-AZ: ${costs.crossAzMonthly.toFixed(0)} • Internet: ${costs.internetEgressMonthly.toFixed(0)}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="text-[11px] font-mono uppercase text-slate-500">Simulated Burn (1s = 1 day)</div>
          <div className="text-2xl font-extrabold font-mono text-blue-700 mt-1">
            ${Math.round(sim.burnedDollars).toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Wasted so far: <span className="text-rose-600 font-semibold">${Math.round(sim.wastedDollars).toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Main Stage: Animated SVG VPC Topology + Right Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div
          className={`lg:col-span-8 rounded-2xl border p-5 space-y-3 transition-colors ${
            darkCanvas
              ? "bg-[#0b1120] border-slate-800 text-slate-100 shadow-lg"
              : "bg-white border-slate-200 text-slate-900"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className={`text-base font-bold ${darkCanvas ? "text-white" : "text-slate-900"}`}>
                Live AWS VPC Packet Flow ({config.azCount} AZ{config.azCount > 1 ? "s" : ""})
              </h2>
              <p className={`text-xs ${darkCanvas ? "text-slate-400" : "text-slate-500"}`}>
                Red packets pay $0.045/GB NAT processing. Green packets bypass NAT via S3 Gateway Endpoint ($0/GB).
              </p>
            </div>
            <span
              className={`text-[11px] font-mono px-2.5 py-0.5 rounded font-semibold ${
                config.hasS3GatewayEndpoint
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                  : "bg-rose-500/20 text-rose-300 border border-rose-500/30"
              }`}
            >
              {config.hasS3GatewayEndpoint ? "S3 Endpoint: ACTIVE ($0/GB)" : "S3 Traffic Leaking Through NAT!"}
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 680 350" className="w-full h-auto min-w-[520px]" role="img" aria-label="AWS VPC NAT Gateway animated packet flow diagram">
              {/* Guide lines */}
              {/* Private subnets -> S3 Endpoint */}
              <line
                x1="160"
                y1="110"
                x2="285"
                y2="75"
                stroke={config.hasS3GatewayEndpoint ? "#10b981" : "#334155"}
                strokeWidth={config.hasS3GatewayEndpoint ? 2 : 1}
                strokeDasharray={config.hasS3GatewayEndpoint ? "none" : "4 4"}
              />
              <line
                x1="160"
                y1="250"
                x2="285"
                y2="75"
                stroke={config.hasS3GatewayEndpoint ? "#10b981" : "#334155"}
                strokeWidth={config.hasS3GatewayEndpoint ? 1.5 : 1}
                strokeDasharray="4 4"
              />
              <line
                x1="385"
                y1="75"
                x2="515"
                y2="75"
                stroke={config.hasS3GatewayEndpoint ? "#10b981" : "#334155"}
                strokeWidth={config.hasS3GatewayEndpoint ? 2 : 1}
                strokeDasharray={config.hasS3GatewayEndpoint ? "none" : "4 4"}
              />

              {/* Private subnets -> NAT Gateway */}
              <line x1="160" y1="110" x2="285" y2="180" stroke="#475569" strokeWidth="2" />
              <line x1="160" y1="250" x2="285" y2="180" stroke="#475569" strokeWidth="2" />

              {/* NAT Gateway -> S3 / Internet / ECR */}
              <line
                x1="385"
                y1="180"
                x2="515"
                y2="75"
                stroke={!config.hasS3GatewayEndpoint ? "#f43f5e" : "#334155"}
                strokeWidth={!config.hasS3GatewayEndpoint ? 2 : 1}
                strokeDasharray={!config.hasS3GatewayEndpoint ? "none" : "4 4"}
              />
              <line x1="385" y1="180" x2="515" y2="180" stroke="#f59e0b" strokeWidth="2" />
              <line
                x1="385"
                y1="180"
                x2="515"
                y2="285"
                stroke={!config.hasEcrInterfaceEndpoint ? "#f43f5e" : "#334155"}
                strokeWidth={!config.hasEcrInterfaceEndpoint ? 2 : 1}
                strokeDasharray={!config.hasEcrInterfaceEndpoint ? "none" : "4 4"}
              />

              {/* ECR Endpoint lines */}
              <line
                x1="160"
                y1="250"
                x2="285"
                y2="285"
                stroke={config.hasEcrInterfaceEndpoint ? "#38bdf8" : "#334155"}
                strokeWidth={config.hasEcrInterfaceEndpoint ? 2 : 1}
                strokeDasharray={config.hasEcrInterfaceEndpoint ? "none" : "4 4"}
              />
              <line
                x1="385"
                y1="285"
                x2="515"
                y2="285"
                stroke={config.hasEcrInterfaceEndpoint ? "#38bdf8" : "#334155"}
                strokeWidth={config.hasEcrInterfaceEndpoint ? 2 : 1}
                strokeDasharray={config.hasEcrInterfaceEndpoint ? "none" : "4 4"}
              />

              {/* Cross-AZ vertical link */}
              {config.azCount > 1 && (
                <line x1="115" y1="145" x2="115" y2="215" stroke="#f97316" strokeWidth="1.5" strokeDasharray="3 3" />
              )}

              {/* Nodes */}
              {/* AZ-a Private Subnet */}
              <g>
                <rect x="45" y="78" width="140" height="64" rx="12" fill={darkCanvas ? "#1e293b" : "#f1f5f9"} stroke="#3b82f6" strokeWidth="1.5" />
                <text x="115" y="106" textAnchor="middle" fill={darkCanvas ? "#f8fafc" : "#0f172a"} fontSize="12" fontWeight="700">Private Subnet</text>
                <text x="115" y="124" textAnchor="middle" fill="#60a5fa" fontSize="10" fontFamily="monospace">AZ-a (EC2 / EKS)</text>
              </g>

              {/* AZ-b Private Subnet */}
              <g opacity={config.azCount > 1 ? 1 : 0.35}>
                <rect x="45" y="218" width="140" height="64" rx="12" fill={darkCanvas ? "#1e293b" : "#f1f5f9"} stroke="#6366f1" strokeWidth="1.5" />
                <text x="115" y="246" textAnchor="middle" fill={darkCanvas ? "#f8fafc" : "#0f172a"} fontSize="12" fontWeight="700">Private Subnet</text>
                <text x="115" y="264" textAnchor="middle" fill="#818cf8" fontSize="10" fontFamily="monospace">AZ-b ({config.azCount > 1 ? "Active" : "Disabled"})</text>
              </g>

              {/* S3 Gateway Endpoint */}
              <g opacity={config.hasS3GatewayEndpoint ? 1 : 0.45}>
                <rect
                  x="265"
                  y="46"
                  width="140"
                  height="58"
                  rx="12"
                  fill={darkCanvas ? "#064e3b" : "#ecfdf5"}
                  stroke={config.hasS3GatewayEndpoint ? "#10b981" : "#64748b"}
                  strokeWidth="1.5"
                />
                <text x="335" y="72" textAnchor="middle" fill={darkCanvas ? "#ecfdf5" : "#065f46"} fontSize="11" fontWeight="700">S3 Gateway EP</text>
                <text x="335" y="89" textAnchor="middle" fill={darkCanvas ? "#6ee7b7" : "#047857"} fontSize="10" fontFamily="monospace">$0.00 / GB</text>
              </g>

              {/* NAT Gateway / fck-nat */}
              <g>
                <rect
                  x="265"
                  y="148"
                  width="140"
                  height="64"
                  rx="12"
                  fill={darkCanvas ? (config.natMode === "fck-nat" ? "#164e63" : "#4c0519") : "#fff1f2"}
                  stroke={config.natMode === "fck-nat" ? "#22d3ee" : "#f43f5e"}
                  strokeWidth="2"
                />
                <text x="335" y="176" textAnchor="middle" fill={darkCanvas ? "#ffffff" : "#881337"} fontSize="12" fontWeight="700">
                  {config.natMode === "fck-nat" ? "fck-nat EC2" : "AWS NAT Gateway"}
                </text>
                <text x="335" y="194" textAnchor="middle" fill={config.natMode === "fck-nat" ? "#67e8f9" : "#fda4af"} fontSize="10" fontFamily="monospace">
                  {config.natMode === "fck-nat" ? "$3.50/mo • $0/GB" : "$32.85/mo + $0.045/GB"}
                </text>
              </g>

              {/* ECR Interface Endpoint */}
              <g opacity={config.hasEcrInterfaceEndpoint ? 1 : 0.45}>
                <rect
                  x="265"
                  y="256"
                  width="140"
                  height="58"
                  rx="12"
                  fill={darkCanvas ? "#0c4a6e" : "#f0f9ff"}
                  stroke={config.hasEcrInterfaceEndpoint ? "#38bdf8" : "#64748b"}
                  strokeWidth="1.5"
                />
                <text x="335" y="282" textAnchor="middle" fill={darkCanvas ? "#e0f2fe" : "#075985"} fontSize="11" fontWeight="700">ECR Interface EP</text>
                <text x="335" y="299" textAnchor="middle" fill={darkCanvas ? "#7dd3fc" : "#0284c7"} fontSize="10" fontFamily="monospace">$14.60/AZ + $0.01/GB</text>
              </g>

              {/* Destinations */}
              <g>
                <rect x="515" y="48" width="125" height="54" rx="12" fill={darkCanvas ? "#1e293b" : "#f8fafc"} stroke="#10b981" strokeWidth="1.5" />
                <text x="577" y="72" textAnchor="middle" fill={darkCanvas ? "#f8fafc" : "#0f172a"} fontSize="12" fontWeight="700">Amazon S3</text>
                <text x="577" y="88" textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="monospace">{(config.monthlyS3GB / 1000).toFixed(0)} TB/mo</text>
              </g>
              <g>
                <rect x="515" y="153" width="125" height="54" rx="12" fill={darkCanvas ? "#1e293b" : "#f8fafc"} stroke="#f59e0b" strokeWidth="1.5" />
                <text x="577" y="177" textAnchor="middle" fill={darkCanvas ? "#f8fafc" : "#0f172a"} fontSize="12" fontWeight="700">Public Internet</text>
                <text x="577" y="193" textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="monospace">{(config.monthlyInternetGB / 1000).toFixed(1)} TB/mo</text>
              </g>
              <g>
                <rect x="515" y="258" width="125" height="54" rx="12" fill={darkCanvas ? "#1e293b" : "#f8fafc"} stroke="#38bdf8" strokeWidth="1.5" />
                <text x="577" y="282" textAnchor="middle" fill={darkCanvas ? "#f8fafc" : "#0f172a"} fontSize="12" fontWeight="700">Amazon ECR</text>
                <text x="577" y="298" textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="monospace">{(config.monthlyEcrGB / 1000).toFixed(1)} TB/mo</text>
              </g>

              {/* Animated Glowing Packets */}
              {sim.packets.map((pkt) => {
                const pos = sampleRoute(pkt);
                return (
                  <g key={pkt.id}>
                    <circle cx={pos.x} cy={pos.y} r="7" fill={pos.color} opacity="0.25" />
                    <circle cx={pos.x} cy={pos.y} r="4" fill={pos.color} />
                  </g>
                );
              })}
            </svg>
          </div>

          <div className={`flex flex-wrap items-center gap-4 text-[11px] ${darkCanvas ? "text-slate-300" : "text-slate-600"}`}>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-rose-500 inline-block" /> NAT Leak ($0.045/GB)</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block" /> S3 Gateway EP ($0/GB)</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-cyan-400 inline-block" /> fck-nat ($0/GB)</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-orange-500 inline-block" /> Cross-AZ ($0.02/GB)</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-400 inline-block" /> Internet Egress ($0.09/GB)</span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs">
          <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2">VPC Architecture &amp; Traffic</h3>

          <div>
            <span className="font-semibold text-slate-700 block mb-1.5">NAT Architecture</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "managed-per-az", label: "NAT / AZ" },
                  { id: "single-shared-nat", label: "1 Shared" },
                  { id: "fck-nat", label: "fck-nat" },
                ] as { id: NatArchitecture; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateConfig({ ...config, natMode: m.id })}
                  className={`py-1.5 px-2 rounded-lg border font-semibold transition-colors ${
                    config.natMode === m.id
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 cursor-pointer">
              <span className="font-semibold text-slate-800">S3 Gateway Endpoint ($0)</span>
              <input
                type="checkbox"
                checked={config.hasS3GatewayEndpoint}
                onChange={(e) => updateConfig({ ...config, hasS3GatewayEndpoint: e.target.checked })}
                className="accent-emerald-600 h-4 w-4"
              />
            </label>
            <label className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 cursor-pointer">
              <span className="font-semibold text-slate-800">ECR Interface Endpoint</span>
              <input
                type="checkbox"
                checked={config.hasEcrInterfaceEndpoint}
                onChange={(e) => updateConfig({ ...config, hasEcrInterfaceEndpoint: e.target.checked })}
                className="accent-blue-600 h-4 w-4"
              />
            </label>
          </div>

          <div>
            <div className="flex justify-between font-semibold text-slate-700 mb-1">
              <span>S3 Backups / Reads</span>
              <span className="font-mono text-blue-700">{(config.monthlyS3GB / 1000).toFixed(0)} TB/mo</span>
            </div>
            <input
              type="range"
              min={1000}
              max={100000}
              step={1000}
              value={config.monthlyS3GB}
              onChange={(e) => updateConfig({ ...config, monthlyS3GB: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </div>

          <div>
            <div className="flex justify-between font-semibold text-slate-700 mb-1">
              <span>ECR Container Pulls</span>
              <span className="font-mono text-blue-700">{(config.monthlyEcrGB / 1000).toFixed(1)} TB/mo</span>
            </div>
            <input
              type="range"
              min={0}
              max={20000}
              step={500}
              value={config.monthlyEcrGB}
              onChange={(e) => updateConfig({ ...config, monthlyEcrGB: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </div>

          <div>
            <div className="flex justify-between font-semibold text-slate-700 mb-1">
              <span>Public Internet APIs</span>
              <span className="font-mono text-blue-700">{(config.monthlyInternetGB / 1000).toFixed(1)} TB/mo</span>
            </div>
            <input
              type="range"
              min={0}
              max={20000}
              step={500}
              value={config.monthlyInternetGB}
              onChange={(e) => updateConfig({ ...config, monthlyInternetGB: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </div>

          <div>
            <div className="flex justify-between font-semibold text-slate-700 mb-1">
              <span>Availability Zones</span>
              <span className="font-mono text-blue-700">{config.azCount} AZ</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {([1, 2, 3] as const).map((az) => (
                <button
                  key={az}
                  type="button"
                  onClick={() => updateConfig({ ...config, azCount: az })}
                  className={`py-1 rounded border font-mono font-semibold ${
                    config.azCount === az ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-600"
                  }`}
                >
                  {az} AZ
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Guided "Try this" Experiments */}
      <div className="p-4 rounded-xl bg-slate-900 text-slate-200 border border-slate-800 text-xs space-y-2">
        <div className="flex items-center gap-2 font-bold text-cyan-300 uppercase tracking-wider text-[11px] font-mono">
          <Zap className="h-3.5 w-3.5" />
          <span>Try these 3 experiments</span>
        </div>
        <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 text-slate-300">
          <li>
            <strong className="text-white">1. Fix the #1 AWS bill trap:</strong> Click{" "}
            <em>Add S3 Gateway Endpoint ($0)</em> — watch red NAT packets instantly turn green and drop your bill by
            $900/mo on 20 TB of S3 traffic.
          </li>
          <li>
            <strong className="text-white">2. Compare 1 Shared NAT vs NAT/AZ:</strong> Switch to <em>1 Shared</em> on 3
            AZs — you save $65/mo in hourly fees, but cross-AZ hairpinning ($0.02/GB) makes the bill higher!
          </li>
          <li>
            <strong className="text-white">3. Swap to fck-nat:</strong> Click <em>fck-nat</em> to eliminate the
            $0.045/GB NAT processing fee completely while keeping $3.50/mo EC2 instances.
          </li>
        </ul>
      </div>
    </div>
  );
}
