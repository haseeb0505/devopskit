export interface K8sSimConfig {
  podCpu: number; // vCPU per pod
  podMemGiB: number; // GiB per pod
  daemonSetCpu: number; // reserved per node
  daemonSetMemGiB: number;
  targetReplicas: number;
  useSpotForKarpenter: boolean;
  /** Mixed workload injects occasional memory-heavy pods (2x RAM) */
  mixedWorkload: boolean;
}

export interface SimNode {
  id: number;
  instanceType: string;
  cpuCapacity: number;
  memCapacityGiB: number;
  allocatableCpu: number;
  allocatableMemGiB: number;
  usedCpu: number;
  usedMemGiB: number;
  podCount: number;
  hourlyCost: number;
  isSpot: boolean;
  state: "booting" | "ready";
  bootRemainingSec: number;
  idleSinceSec: number | null;
}

export interface ClusterState {
  nodes: SimNode[];
  pendingPods: number;
  runningPods: number;
  nextNodeId: number;
  cumulativeCostUSD: number;
}

export interface K8sSimEvent {
  id: number;
  timeSec: number;
  kind: "info" | "warn" | "error" | "success";
  text: string;
}

export interface K8sAutoscalingState {
  config: K8sSimConfig;
  timeSec: number;
  clusterAutoscaler: ClusterState;
  karpenter: ClusterState;
  caMonthlyHistory: number[];
  karpMonthlyHistory: number[];
  caPendingHistory: number[];
  events: K8sSimEvent[];
  nextEventId: number;
}

interface InstanceSpec {
  type: string;
  cpu: number;
  memGiB: number;
  onDemandHourly: number;
  spotHourly: number;
}

// AWS us-east-1 representative EC2 rates
const CA_INSTANCE: InstanceSpec = {
  type: "m6i.2xlarge",
  cpu: 8,
  memGiB: 32,
  onDemandHourly: 0.384,
  spotHourly: 0.155,
};

const KARPENTER_POOL: InstanceSpec[] = [
  { type: "c7g.xlarge", cpu: 4, memGiB: 8, onDemandHourly: 0.145, spotHourly: 0.052 },
  { type: "m7g.xlarge", cpu: 4, memGiB: 16, onDemandHourly: 0.163, spotHourly: 0.059 },
  { type: "m7g.2xlarge", cpu: 8, memGiB: 32, onDemandHourly: 0.326, spotHourly: 0.118 },
  { type: "r7g.2xlarge", cpu: 8, memGiB: 64, onDemandHourly: 0.428, spotHourly: 0.154 },
  { type: "m7g.4xlarge", cpu: 16, memGiB: 64, onDemandHourly: 0.653, spotHourly: 0.235 },
];

const CA_BOOT_SEC = 3.2; // represents ~150s ASG node group spin-up
const KARPENTER_BOOT_SEC = 0.9; // represents ~35s Karpenter direct EC2 launch
const CA_COOLDOWN_SEC = 9.0; // represents 10-min CA scale-down delay
const KARPENTER_CONSOLIDATE_SEC = 1.8; // represents ~30s Karpenter consolidation

function makeNode(
  id: number,
  spec: InstanceSpec,
  config: K8sSimConfig,
  bootSec: number,
  useSpot: boolean
): SimNode {
  return {
    id,
    instanceType: spec.type,
    cpuCapacity: spec.cpu,
    memCapacityGiB: spec.memGiB,
    allocatableCpu: Math.max(0.5, spec.cpu - config.daemonSetCpu),
    allocatableMemGiB: Math.max(1, spec.memGiB - config.daemonSetMemGiB),
    usedCpu: 0,
    usedMemGiB: 0,
    podCount: 0,
    hourlyCost: useSpot ? spec.spotHourly : spec.onDemandHourly,
    isSpot: useSpot,
    state: bootSec <= 0 ? "ready" : "booting",
    bootRemainingSec: Math.max(0, bootSec),
    idleSinceSec: null,
  };
}

function effectivePodSize(config: K8sSimConfig) {
  return {
    cpu: config.podCpu,
    mem: config.mixedWorkload ? config.podMemGiB * 1.45 : config.podMemGiB,
  };
}

function pickKarpenterInstance(
  pendingPods: number,
  config: K8sSimConfig
): InstanceSpec {
  const { cpu, mem } = effectivePodSize(config);
  const needCpu = pendingPods * cpu;
  const needMem = pendingPods * mem;

  // Pick smallest instance that minimizes wasted $/pod while fitting pending demand
  const sorted = [...KARPENTER_POOL].sort((a, b) => {
    const aAllocCpu = Math.max(0.5, a.cpu - config.daemonSetCpu);
    const aAllocMem = Math.max(1, a.memGiB - config.daemonSetMemGiB);
    const bAllocCpu = Math.max(0.5, b.cpu - config.daemonSetCpu);
    const bAllocMem = Math.max(1, b.memGiB - config.daemonSetMemGiB);

    const aFit = Math.max(1, Math.min(Math.floor(aAllocCpu / cpu), Math.floor(aAllocMem / mem)));
    const bFit = Math.max(1, Math.min(Math.floor(bAllocCpu / cpu), Math.floor(bAllocMem / mem)));

    const aUsed = Math.min(pendingPods, aFit);
    const bUsed = Math.min(pendingPods, bFit);
    const aCost = (config.useSpotForKarpenter ? a.spotHourly : a.onDemandHourly) / aUsed;
    const bCost = (config.useSpotForKarpenter ? b.spotHourly : b.onDemandHourly) / bUsed;
    return aCost - bCost;
  });

  // Prefer an instance that can fit at least 1 pod
  const valid = sorted.find(
    (s) => s.cpu - config.daemonSetCpu >= cpu && s.memGiB - config.daemonSetMemGiB >= mem
  );
  if (valid) return valid;
  // Fallback largest if huge pod
  return needMem > needCpu * 5 ? KARPENTER_POOL[3] : KARPENTER_POOL[4];
}

function reconcileCluster(
  prev: ClusterState,
  config: K8sSimConfig,
  timeSec: number,
  dtSec: number,
  isKarpenter: boolean
): ClusterState {
  const { cpu: podCpu, mem: podMem } = effectivePodSize(config);
  let nextNodeId = prev.nextNodeId;

  // 1. Advance booting nodes
  const nodes: SimNode[] = prev.nodes.map((n) => {
    const copy = { ...n };
    if (copy.state === "booting") {
      copy.bootRemainingSec = Math.max(0, copy.bootRemainingSec - dtSec);
      if (copy.bootRemainingSec <= 0) copy.state = "ready";
    }
    return copy;
  });

  // 2. Pack targetReplicas onto READY nodes (First-Fit Decreasing by allocatable CPU)
  const readyNodes = nodes.filter((n) => n.state === "ready");
  for (const n of readyNodes) {
    n.usedCpu = 0;
    n.usedMemGiB = 0;
    n.podCount = 0;
  }

  let remainingToPlace = Math.max(0, config.targetReplicas);
  // Sort ready nodes fullest-capacity first so Karpenter packs densely and leaves smaller nodes empty for consolidation
  const packOrder = [...readyNodes].sort((a, b) => b.allocatableCpu - a.allocatableCpu);

  for (const node of packOrder) {
    if (remainingToPlace <= 0) break;
    const maxByCpu = Math.floor(node.allocatableCpu / podCpu);
    const maxByMem = Math.floor(node.allocatableMemGiB / podMem);
    const capacity = Math.max(0, Math.min(maxByCpu, maxByMem));
    const placed = Math.min(remainingToPlace, capacity);
    node.podCount = placed;
    node.usedCpu = parseFloat((placed * podCpu).toFixed(2));
    node.usedMemGiB = parseFloat((placed * podMem).toFixed(2));
    remainingToPlace -= placed;
  }

  const pendingPods = remainingToPlace;
  const runningPods = config.targetReplicas - pendingPods;

  // 3. Provision new nodes if pendingPods > capacity already booting
  const bootingNodes = nodes.filter((n) => n.state === "booting");
  const bootingPodCapacity = bootingNodes.reduce((acc, n) => {
    const cap = Math.max(0, Math.min(Math.floor(n.allocatableCpu / podCpu), Math.floor(n.allocatableMemGiB / podMem)));
    return acc + cap;
  }, 0);

  let uncoveredPending = Math.max(0, pendingPods - bootingPodCapacity);
  while (uncoveredPending > 0 && nodes.length < 18) {
    const spec = isKarpenter ? pickKarpenterInstance(uncoveredPending, config) : CA_INSTANCE;
    const node = makeNode(
      nextNodeId++,
      spec,
      config,
      isKarpenter ? KARPENTER_BOOT_SEC : CA_BOOT_SEC,
      isKarpenter ? config.useSpotForKarpenter : false
    );
    nodes.push(node);
    const cap = Math.max(
      1,
      Math.min(Math.floor(node.allocatableCpu / podCpu), Math.floor(node.allocatableMemGiB / podMem))
    );
    uncoveredPending = Math.max(0, uncoveredPending - cap);
  }

  // 4. Scale down empty/idle ready nodes after cooldown
  const cooldown = isKarpenter ? KARPENTER_CONSOLIDATE_SEC : CA_COOLDOWN_SEC;
  const keptNodes: SimNode[] = [];
  for (const node of nodes) {
    if (node.state === "ready" && node.podCount === 0 && nodes.length > 1) {
      if (node.idleSinceSec === null) {
        node.idleSinceSec = timeSec;
        keptNodes.push(node);
      } else if (timeSec - node.idleSinceSec < cooldown) {
        keptNodes.push(node);
      }
      // else node terminated!
    } else {
      node.idleSinceSec = null;
      keptNodes.push(node);
    }
  }

  // 5. Accumulate simulated cost (1 sim-sec = 10 real minutes for visible live spend)
  const hourly = keptNodes.reduce((acc, n) => acc + n.hourlyCost, 0);
  const cumulativeCostUSD = prev.cumulativeCostUSD + hourly * (dtSec / 6);

  return {
    nodes: keptNodes,
    pendingPods,
    runningPods,
    nextNodeId,
    cumulativeCostUSD,
  };
}

export function createK8sSimState(config: K8sSimConfig): K8sAutoscalingState {
  // Start with a steady-state baseline
  let s: K8sAutoscalingState = {
    config,
    timeSec: 0,
    clusterAutoscaler: { nodes: [], pendingPods: 0, runningPods: 0, nextNodeId: 1, cumulativeCostUSD: 0 },
    karpenter: { nodes: [], pendingPods: 0, runningPods: 0, nextNodeId: 1, cumulativeCostUSD: 0 },
    caMonthlyHistory: [],
    karpMonthlyHistory: [],
    caPendingHistory: [],
    events: [
      {
        id: 1,
        timeSec: 0,
        kind: "info",
        text: `Steady state: ${config.targetReplicas} replicas (${config.podCpu} vCPU / ${config.podMemGiB} GiB each)`,
      },
    ],
    nextEventId: 2,
  };
  for (let i = 0; i < 20; i++) {
    s = stepK8sSim(s, 0.25);
  }
  return {
    ...s,
    timeSec: 0,
    clusterAutoscaler: { ...s.clusterAutoscaler, cumulativeCostUSD: 0 },
    karpenter: { ...s.karpenter, cumulativeCostUSD: 0 },
    events: [
      {
        id: 1,
        timeSec: 0,
        kind: "info",
        text: `Steady state ready: CA=${s.clusterAutoscaler.nodes.length} nodes vs Karpenter=${s.karpenter.nodes.length} nodes`,
      },
    ],
    nextEventId: 2,
  };
}

export function stepK8sSim(prev: K8sAutoscalingState, dtSec: number): K8sAutoscalingState {
  const timeSec = prev.timeSec + dtSec;
  const nextCa = reconcileCluster(prev.clusterAutoscaler, prev.config, timeSec, dtSec, false);
  const nextKarp = reconcileCluster(prev.karpenter, prev.config, timeSec, dtSec, true);

  const events = [...prev.events];
  let nextEventId = prev.nextEventId;
  const push = (kind: K8sSimEvent["kind"], text: string) => {
    events.unshift({ id: nextEventId++, timeSec, kind, text });
  };

  if (nextKarp.nodes.length > prev.karpenter.nodes.length) {
    const added = nextKarp.nodes[nextKarp.nodes.length - 1];
    push("success", `Karpenter launched ${added.instanceType} (${added.isSpot ? "Spot" : "On-Demand"}, ~35s boot)`);
  } else if (nextKarp.nodes.length < prev.karpenter.nodes.length) {
    push("success", `Karpenter consolidated ${prev.karpenter.nodes.length - nextKarp.nodes.length} empty node(s) immediately`);
  }

  if (nextCa.nodes.length > prev.clusterAutoscaler.nodes.length) {
    push("warn", `Cluster Autoscaler requested ${nextCa.nodes.length - prev.clusterAutoscaler.nodes.length}× m6i.2xlarge via ASG (~150s boot)`);
  } else if (nextCa.nodes.length < prev.clusterAutoscaler.nodes.length) {
    push("info", `Cluster Autoscaler finally terminated ${prev.clusterAutoscaler.nodes.length - nextCa.nodes.length} idle node(s) after 10-min cooldown`);
  }

  const caSum = getClusterSummary(nextCa);
  const karpSum = getClusterSummary(nextKarp);

  return {
    config: prev.config,
    timeSec,
    clusterAutoscaler: nextCa,
    karpenter: nextKarp,
    caMonthlyHistory: [...prev.caMonthlyHistory, caSum.monthlyCost].slice(-60),
    karpMonthlyHistory: [...prev.karpMonthlyHistory, karpSum.monthlyCost].slice(-60),
    caPendingHistory: [...prev.caPendingHistory, caSum.pendingPods].slice(-60),
    events: events.slice(0, 14),
    nextEventId,
  };
}

export function getClusterSummary(cluster: ClusterState) {
  const hourly = cluster.nodes.reduce((acc, n) => acc + n.hourlyCost, 0);
  const monthly = hourly * 730;
  const totalCpu = cluster.nodes.reduce((acc, n) => acc + n.cpuCapacity, 0);
  const usedCpu = cluster.nodes.reduce((acc, n) => acc + n.usedCpu, 0);
  const totalMem = cluster.nodes.reduce((acc, n) => acc + n.memCapacityGiB, 0);
  const usedMem = cluster.nodes.reduce((acc, n) => acc + n.usedMemGiB, 0);

  const cpuUtilPct = totalCpu > 0 ? Math.round((usedCpu / totalCpu) * 100) : 0;
  const memUtilPct = totalMem > 0 ? Math.round((usedMem / totalMem) * 100) : 0;
  const effectiveUtilPct = Math.max(cpuUtilPct, memUtilPct);
  const idleWasteMonthly = Math.round(monthly * (1 - effectiveUtilPct / 100));

  return {
    nodeCount: cluster.nodes.length,
    bootingCount: cluster.nodes.filter((n) => n.state === "booting").length,
    hourlyCost: parseFloat(hourly.toFixed(3)),
    monthlyCost: Math.round(monthly),
    cpuUtilPct,
    memUtilPct,
    idleWasteMonthly,
    pendingPods: cluster.pendingPods,
    runningPods: cluster.runningPods,
  };
}
