"use client";

import { useEffect, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Moon,
  Sun,
  Flame,
  TrendingDown,
  Zap,
  DollarSign,
  Server,
  Clock,
} from "lucide-react";
import {
  createK8sSimState,
  stepK8sSim,
  getClusterSummary,
  type K8sSimConfig,
  type K8sAutoscalingState,
  type SimNode,
} from "@/lib/simulators/k8sAutoscaling";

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
    label: "Memory-Heavy JVM Fleet",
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
    label: "On-Demand Only (No Spot)",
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

function NodeCard({ node, darkCanvas, accent }: { node: SimNode; darkCanvas: boolean; accent: "amber" | "emerald" }) {
  const cpuPct = Math.min(100, Math.round((node.usedCpu / node.cpuCapacity) * 100));
  const memPct = Math.min(100, Math.round((node.usedMemGiB / node.memCapacityGiB) * 100));
  const isBooting = node.state === "booting";
  const isIdle = node.state === "ready" && node.podCount === 0;

  return (
    <div
      className={`p-3 rounded-xl border text-xs transition-all ${
        isBooting
          ? darkCanvas
            ? "bg-blue-950/50 border-blue-500/50 animate-pulse"
            : "bg-blue-50 border-blue-300 animate-pulse"
          : isIdle
            ? darkCanvas
              ? "bg-amber-950/40 border-amber-500/50"
              : "bg-amber-50 border-amber-300"
            : darkCanvas
              ? "bg-slate-900/90 border-slate-700"
              : "bg-slate-50 border-slate-200"
      }`}
    >
      <div className="flex items-center justify-between gap-1 mb-2">
        <span className={`font-mono font-bold text-[11px] ${darkCanvas ? "text-white" : "text-slate-900"}`}>
          {node.instanceType}
        </span>
        <div className="flex items-center gap-1">
          {node.isSpot && (
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono text-[9px] font-bold">
              SPOT
            </span>
          )}
          <span className={`font-mono text-[10px] ${darkCanvas ? "text-slate-400" : "text-slate-500"}`}>
            ${node.hourlyCost.toFixed(3)}/hr
          </span>
        </div>
      </div>

      {isBooting ? (
        <div className="py-2 text-center font-mono text-[11px] text-blue-400 font-semibold">
          Provisioning EC2... ({node.bootRemainingSec.toFixed(1)}s)
        </div>
      ) : (
        <div className="space-y-1.5">
          <div>
            <div className="flex justify-between text-[10px] font-mono mb-0.5">
              <span className={darkCanvas ? "text-slate-400" : "text-slate-500"}>CPU {cpuPct}%</span>
              <span className={darkCanvas ? "text-slate-300" : "text-slate-700"}>{node.podCount} pods</span>
            </div>
            <div className={`h-1.5 rounded-full overflow-hidden ${darkCanvas ? "bg-slate-800" : "bg-slate-200"}`}>
              <div
                className={`h-full transition-all ${accent === "emerald" ? "bg-emerald-500" : "bg-amber-500"}`}
                style={{ width: `${cpuPct}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[10px] font-mono mb-0.5">
              <span className={darkCanvas ? "text-slate-400" : "text-slate-500"}>RAM {memPct}%</span>
              <span className={darkCanvas ? "text-slate-400" : "text-slate-500"}>
                {node.usedMemGiB}/{node.memCapacityGiB}G
              </span>
            </div>
            <div className={`h-1.5 rounded-full overflow-hidden ${darkCanvas ? "bg-slate-800" : "bg-slate-200"}`}>
              <div className="h-full bg-cyan-500 transition-all" style={{ width: `${memPct}%` }} />
            </div>
          </div>
          {isIdle && (
            <div className="text-[10px] font-mono text-amber-400 font-semibold pt-0.5">
              IDLE — burning $/hr in cooldown
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function K8sAutoscalingSimulator() {
  const [config, setConfig] = useState<K8sSimConfig>(PRESETS[0].config);
  const [sim, setSim] = useState<K8sAutoscalingState>(() => createK8sSimState(PRESETS[0].config));
  const [running, setRunning] = useState(true);
  const [darkCanvas, setDarkCanvas] = useState(true);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSim((prev) => stepK8sSim(prev, 0.2));
    }, 180);
    return () => window.clearInterval(id);
  }, [running]);

  const updateConfig = (next: K8sSimConfig, reset = false) => {
    setConfig(next);
    if (reset) {
      setSim(createK8sSimState(next));
    } else {
      setSim((prev) => ({ ...prev, config: next }));
    }
  };

  const ca = getClusterSummary(sim.clusterAutoscaler);
  const karp = getClusterSummary(sim.karpenter);
  const monthlySavings = Math.max(0, ca.monthlyCost - karp.monthlyCost);
  const savingsPct = ca.monthlyCost > 0 ? Math.round((monthlySavings / ca.monthlyCost) * 100) : 0;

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
              updateConfig({ ...config, targetReplicas: Math.min(90, config.targetReplicas + 25) })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors"
          >
            <Flame className="h-3.5 w-3.5" /> +25 Pod Spike
          </button>
          <button
            type="button"
            onClick={() =>
              updateConfig({ ...config, targetReplicas: Math.max(4, Math.round(config.targetReplicas * 0.3)) })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-colors"
          >
            <TrendingDown className="h-3.5 w-3.5" /> Drop Load (-70%)
          </button>
          <button
            type="button"
            onClick={() => setSim(createK8sSimState(config))}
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
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 transition-colors"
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
            <span>Cluster Autoscaler</span>
            <Server className="h-3.5 w-3.5 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
            ${ca.monthlyCost.toLocaleString()}<span className="text-xs font-normal text-slate-500">/mo</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {ca.nodeCount} nodes • ${ca.hourlyCost.toFixed(2)}/hr • Waste: ~${ca.idleWasteMonthly}/mo
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-emerald-200 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-emerald-700">
            <span>Karpenter</span>
            <Zap className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-emerald-700 mt-1">
            ${karp.monthlyCost.toLocaleString()}<span className="text-xs font-normal text-slate-500">/mo</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {karp.nodeCount} nodes • ${karp.hourlyCost.toFixed(2)}/hr • CPU util: {karp.cpuUtilPct}%
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-emerald-800">
            <span>Karpenter Savings</span>
            <DollarSign className="h-3.5 w-3.5 text-emerald-700" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-emerald-800 mt-1">
            ${monthlySavings.toLocaleString()}<span className="text-xs font-normal">/mo</span>
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
            {savingsPct}% lower compute bill (${(monthlySavings * 12).toLocaleString()}/yr)
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-slate-500">
            <span>Pending Pods Queue</span>
            <Clock className="h-3.5 w-3.5 text-slate-500" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
            <span className={ca.pendingPods > 0 ? "text-amber-600" : ""}>{ca.pendingPods}</span>
            <span className="text-sm font-normal text-slate-400"> CA vs </span>
            <span className={karp.pendingPods > 0 ? "text-blue-600" : "text-emerald-600"}>{karp.pendingPods}</span>
            <span className="text-sm font-normal text-slate-400"> Karp</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Target workload: {config.targetReplicas} replicas
          </div>
        </div>
      </div>

      {/* Side-by-side Dark/Light Cluster Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Cluster Autoscaler */}
        <div
          className={`rounded-2xl border p-5 space-y-4 transition-colors ${
            darkCanvas ? "bg-[#0b1120] border-slate-800 text-slate-100 shadow-lg" : "bg-white border-slate-200 text-slate-900"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className={`text-base font-bold ${darkCanvas ? "text-white" : "text-slate-900"}`}>
                Cluster Autoscaler (Static m6i.2xlarge ASG)
              </h2>
              <p className={`text-xs ${darkCanvas ? "text-slate-400" : "text-slate-500"}`}>
                ~150s ASG boot • 10-min scale-down cooldown • On-Demand homogeneous pool
              </p>
            </div>
            {ca.pendingPods > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 font-mono text-xs font-bold">
                {ca.pendingPods} PENDING
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {sim.clusterAutoscaler.nodes.map((node) => (
              <NodeCard key={node.id} node={node} darkCanvas={darkCanvas} accent="amber" />
            ))}
          </div>
        </div>

        {/* Right: Karpenter */}
        <div
          className={`rounded-2xl border p-5 space-y-4 transition-colors ${
            darkCanvas ? "bg-[#0b1120] border-slate-800 text-slate-100 shadow-lg" : "bg-white border-slate-200 text-slate-900"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className={`text-base font-bold ${darkCanvas ? "text-white" : "text-slate-900"}`}>
                Karpenter (Dynamic Graviton + Consolidation)
              </h2>
              <p className={`text-xs ${darkCanvas ? "text-slate-400" : "text-slate-500"}`}>
                ~35s direct EC2 launch • Active consolidation • Right-sized c7g/m7g/r7g
              </p>
            </div>
            {karp.pendingPods > 0 ? (
              <span className="px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/40 font-mono text-xs font-bold">
                {karp.pendingPods} PENDING
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono text-xs font-bold">
                0 PENDING
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {sim.karpenter.nodes.map((node) => (
              <NodeCard key={node.id} node={node} darkCanvas={darkCanvas} accent="emerald" />
            ))}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-4 gap-5 text-xs">
        <div>
          <div className="flex justify-between font-semibold text-slate-800 mb-1">
            <span>Target Pod Replicas</span>
            <span className="font-mono text-blue-700">{config.targetReplicas} pods</span>
          </div>
          <input
            type="range"
            min={4}
            max={90}
            step={2}
            value={config.targetReplicas}
            onChange={(e) => updateConfig({ ...config, targetReplicas: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </div>

        <div>
          <div className="flex justify-between font-semibold text-slate-800 mb-1">
            <span>Pod CPU Request</span>
            <span className="font-mono text-blue-700">{config.podCpu.toFixed(1)} vCPU</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={3.0}
            step={0.5}
            value={config.podCpu}
            onChange={(e) => updateConfig({ ...config, podCpu: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </div>

        <div>
          <div className="flex justify-between font-semibold text-slate-800 mb-1">
            <span>Pod RAM Request</span>
            <span className="font-mono text-blue-700">{config.podMemGiB.toFixed(1)} GiB</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={8.0}
            step={0.5}
            value={config.podMemGiB}
            onChange={(e) => updateConfig({ ...config, podMemGiB: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </div>

        <div className="space-y-2">
          <label className="flex items-center justify-between p-2 rounded-lg border border-slate-200 cursor-pointer">
            <span className="font-semibold text-slate-800">Karpenter Spot Nodes</span>
            <input
              type="checkbox"
              checked={config.useSpotForKarpenter}
              onChange={(e) => updateConfig({ ...config, useSpotForKarpenter: e.target.checked }, true)}
              className="accent-emerald-600 h-4 w-4"
            />
          </label>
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
            <strong className="text-white">1. Race a traffic spike:</strong> Hit <em>+25 Pod Spike</em> — watch
            Karpenter clear pending pods in ~1s while Cluster Autoscaler waits on ASG scaling groups.
          </li>
          <li>
            <strong className="text-white">2. Watch idle cooldown waste:</strong> Click <em>Drop Load (-70%)</em> —
            Karpenter consolidates empty nodes immediately while CA keeps idle <code>m6i.2xlarge</code> nodes billing.
          </li>
          <li>
            <strong className="text-white">3. Toggle Spot off:</strong> Uncheck <em>Karpenter Spot Nodes</em> to see
            how much Karpenter still saves on On-Demand alone via Graviton right-sizing.
          </li>
        </ul>
      </div>
    </div>
  );
}
