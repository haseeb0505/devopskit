/**
 * Pure-TypeScript deterministic simulation engine for Multi-AZ Load Balancing
 * & AWS Cross-AZ Data Transfer Tax ($0.02/GB round-trip).
 * Compares Round Robin, Least Connections, and AZ-Aware (Topology-Aware) routing
 * with server crashes, health-check failover, and noisy-neighbor slow nodes.
 */

export type LbAlgorithm = "round-robin" | "least-connections" | "az-aware";
export type AzId = "AZ-a" | "AZ-b" | "AZ-c";

export interface BackendServer {
  id: string;
  az: AzId;
  capacityRps: number;
  speedFactor: number; // 1.0 normal, 0.55 noisy neighbor
  status: "healthy" | "failing" | "ejected";
  failCountdownTicks: number;
  currentLoadRps: number;
  utilizationPct: number;
}

export interface MultiAzLbConfig {
  incomingRps: number;
  serversPerAz: number; // 1..3 (3..9 total)
  capacityPerServer: number; // e.g., 120 RPS
  algorithm: LbAlgorithm;
  avgPayloadKb: number; // e.g., 64 KB per request+response
  noisyNeighbor: boolean;
}

export interface LbEvent {
  id: number;
  timeSec: number;
  kind: "info" | "warn" | "error" | "success";
  text: string;
}

export interface LbHistoryPoint {
  timeSec: number;
  servedRps: number;
  p95Ms: number;
  failedRps: number;
}

export interface MultiAzLbSimState {
  timeSec: number;
  config: MultiAzLbConfig;
  servers: BackendServer[];
  effectiveIncomingRps: number;
  servedRps: number;
  failedRps: number;
  failedPct: number;
  p95LatencyMs: number;
  crossAzPct: number;
  monthlyCrossAzCost: number;
  monthlyCrossAzSavings: number;
  spikeTicksRemaining: number;
  events: LbEvent[];
  nextEventId: number;
  history: LbHistoryPoint[];
}

export const DEFAULT_MULTI_AZ_CONFIG: MultiAzLbConfig = {
  incomingRps: 480,
  serversPerAz: 2,
  capacityPerServer: 120,
  algorithm: "round-robin",
  avgPayloadKb: 96,
  noisyNeighbor: true,
};

const AZ_LIST: AzId[] = ["AZ-a", "AZ-b", "AZ-c"];

function pushEvent(
  events: LbEvent[],
  nextId: number,
  timeSec: number,
  kind: LbEvent["kind"],
  text: string
): { events: LbEvent[]; nextId: number } {
  return {
    events: [{ id: nextId, timeSec, kind, text }, ...events].slice(0, 14),
    nextId: nextId + 1,
  };
}

function buildServers(config: MultiAzLbConfig): BackendServer[] {
  const servers: BackendServer[] = [];
  let idx = 1;
  for (const az of AZ_LIST) {
    for (let s = 1; s <= config.serversPerAz; s++) {
      // Make the 2nd server in AZ-a a noisy-neighbor slow node when enabled
      const isSlow = config.noisyNeighbor && idx === 2;
      const speedFactor = isSlow ? 0.55 : 1.0;
      servers.push({
        id: `web-${az.slice(-1)}${s}`,
        az,
        capacityRps: Math.round(config.capacityPerServer * speedFactor),
        speedFactor,
        status: "healthy",
        failCountdownTicks: 0,
        currentLoadRps: 0,
        utilizationPct: 0,
      });
      idx++;
    }
  }
  return servers;
}

export function createMultiAzLbState(
  config: MultiAzLbConfig = DEFAULT_MULTI_AZ_CONFIG
): MultiAzLbSimState {
  const base: MultiAzLbSimState = {
    timeSec: 0,
    config: { ...config },
    servers: buildServers(config),
    effectiveIncomingRps: config.incomingRps,
    servedRps: config.incomingRps,
    failedRps: 0,
    failedPct: 0,
    p95LatencyMs: 28,
    crossAzPct: config.algorithm === "az-aware" ? 0 : 66.7,
    monthlyCrossAzCost: 0,
    monthlyCrossAzSavings: 0,
    spikeTicksRemaining: 0,
    events: [
      {
        id: 1,
        timeSec: 0,
        kind: "info",
        text: `Multi-AZ ALB initialized with ${config.serversPerAz * 3} servers across 3 AZs (${config.algorithm}).`,
      },
    ],
    nextEventId: 2,
    history: [],
  };
  return stepMultiAzLbSim(base, 0);
}

export function crashServer(state: MultiAzLbSimState): MultiAzLbSimState {
  const target = state.servers.find((s) => s.status === "healthy");
  if (!target) {
    const { events, nextId } = pushEvent(
      state.events,
      state.nextEventId,
      state.timeSec,
      "error",
      "All backend servers are already down! Click Recover All."
    );
    return { ...state, events, nextEventId: nextId };
  }
  const servers = state.servers.map((s) =>
    s.id === target.id
      ? { ...s, status: "failing" as const, failCountdownTicks: 4 }
      : s
  );
  const { events, nextId } = pushEvent(
    state.events,
    state.nextEventId,
    state.timeSec,
    "error",
    `${target.id} (${target.az}) crashed! Blackholing traffic until health check ejects it (~4s).`
  );
  return { ...state, servers, events, nextEventId: nextId };
}

export function recoverAllServers(state: MultiAzLbSimState): MultiAzLbSimState {
  const servers = state.servers.map((s) => ({
    ...s,
    status: "healthy" as const,
    failCountdownTicks: 0,
  }));
  const { events, nextId } = pushEvent(
    state.events,
    state.nextEventId,
    state.timeSec,
    "success",
    `All ${servers.length} servers recovered and rejoined healthy target groups across AZ-a/b/c.`
  );
  return { ...state, servers, events, nextEventId: nextId };
}

export function triggerLbSpike(state: MultiAzLbSimState): MultiAzLbSimState {
  const { events, nextId } = pushEvent(
    state.events,
    state.nextEventId,
    state.timeSec,
    "warn",
    `Traffic spike ×3 triggered (${state.config.incomingRps * 3} req/s incoming)!`
  );
  return { ...state, spikeTicksRemaining: 10, events, nextEventId: nextId };
}

export function stepMultiAzLbSim(
  prev: MultiAzLbSimState,
  dtSec = 1
): MultiAzLbSimState {
  const timeSec = +(prev.timeSec + dtSec).toFixed(2);
  let events = prev.events;
  let nextEventId = prev.nextEventId;

  // Advance health check ejections
  const servers: BackendServer[] = prev.servers.map((s) => {
    if (s.status === "failing" && dtSec > 0) {
      const rem = s.failCountdownTicks - 1;
      if (rem <= 0) {
        const pushed = pushEvent(
          events,
          nextEventId,
          timeSec,
          "warn",
          `Health check ejected ${s.id} (${s.az}) from ALB target pool — traffic rerouted.`
        );
        events = pushed.events;
        nextEventId = pushed.nextId;
        return { ...s, status: "ejected", failCountdownTicks: 0, currentLoadRps: 0, utilizationPct: 0 };
      }
      return { ...s, failCountdownTicks: rem };
    }
    return { ...s };
  });

  const spikeMult = prev.spikeTicksRemaining > 0 ? 3 : 1;
  const spikeTicksRemaining = dtSec > 0 ? Math.max(0, prev.spikeTicksRemaining - 1) : prev.spikeTicksRemaining;
  const effectiveIncomingRps = Math.round(prev.config.incomingRps * spikeMult);

  // Active pool seen by LB (healthy + failing-not-yet-ejected)
  const pool = servers.filter((s) => s.status !== "ejected");
  let servedRps = 0;
  let failedRps = 0;
  let crossAzRps = 0;

  // Reset loads
  for (const s of servers) {
    s.currentLoadRps = 0;
    s.utilizationPct = 0;
  }

  if (pool.length === 0) {
    failedRps = effectiveIncomingRps;
  } else if (prev.config.algorithm === "round-robin") {
    // Even split across every server in the pool regardless of capacity or AZ
    const perServer = effectiveIncomingRps / pool.length;
    for (const s of pool) {
      s.currentLoadRps = perServer;
      if (s.status === "failing") {
        failedRps += perServer;
        s.utilizationPct = 100;
      } else {
        const served = Math.min(perServer, s.capacityRps);
        servedRps += served;
        failedRps += Math.max(0, perServer - s.capacityRps);
        s.utilizationPct = Math.min(130, Math.round((perServer / s.capacityRps) * 100));
      }
    }
    // 2/3 of requests land in a different AZ than the ingress ALB node
    crossAzRps = effectiveIncomingRps * (2 / 3);
  } else if (prev.config.algorithm === "least-connections") {
    // Weighted by effective capacity for healthy nodes; failing nodes look "fast/empty" and attract extra load!
    const totalWeight = pool.reduce(
      (sum, s) => sum + (s.status === "failing" ? prev.config.capacityPerServer * 1.4 : s.capacityRps),
      0
    );
    for (const s of pool) {
      const weight = s.status === "failing" ? prev.config.capacityPerServer * 1.4 : s.capacityRps;
      const load = effectiveIncomingRps * (weight / Math.max(1, totalWeight));
      s.currentLoadRps = load;
      if (s.status === "failing") {
        failedRps += load;
        s.utilizationPct = 100;
      } else {
        const served = Math.min(load, s.capacityRps);
        servedRps += served;
        failedRps += Math.max(0, load - s.capacityRps);
        s.utilizationPct = Math.min(130, Math.round((load / s.capacityRps) * 100));
      }
    }
    crossAzRps = effectiveIncomingRps * (2 / 3);
  } else {
    // AZ-Aware (Topology-Aware Routing): each AZ receives 1/3 of ingress traffic and keeps it local if healthy capacity exists
    const rpsPerAz = effectiveIncomingRps / 3;
    let overflowToCrossAz = 0;

    for (const az of AZ_LIST) {
      const azPool = pool.filter((s) => s.az === az);
      if (azPool.length === 0) {
        overflowToCrossAz += rpsPerAz;
        continue;
      }
      const azCap = azPool.reduce((sum, s) => sum + (s.status === "healthy" ? s.capacityRps : 0), 0);
      const localHandled = Math.min(rpsPerAz, azCap > 0 ? Math.max(rpsPerAz, azCap) : rpsPerAz);
      const weightSum = azPool.reduce((sum, s) => sum + Math.max(1, s.capacityRps), 0);
      for (const s of azPool) {
        const load = localHandled * (Math.max(1, s.capacityRps) / weightSum);
        s.currentLoadRps += load;
      }
      if (azCap < rpsPerAz && azPool.every((s) => s.status !== "healthy")) {
        overflowToCrossAz += rpsPerAz;
      }
    }

    // Spill any completely-down AZ's traffic across surviving healthy AZs (cross-AZ failover!)
    if (overflowToCrossAz > 0) {
      const healthyPool = pool.filter((s) => s.status === "healthy");
      if (healthyPool.length > 0) {
        crossAzRps += overflowToCrossAz;
        const wSum = healthyPool.reduce((sum, s) => sum + s.capacityRps, 0);
        for (const s of healthyPool) {
          s.currentLoadRps += overflowToCrossAz * (s.capacityRps / Math.max(1, wSum));
        }
      } else {
        failedRps += overflowToCrossAz;
      }
    }

    for (const s of pool) {
      if (s.status === "failing") {
        failedRps += s.currentLoadRps;
        s.utilizationPct = 100;
      } else {
        const served = Math.min(s.currentLoadRps, s.capacityRps);
        servedRps += served;
        failedRps += Math.max(0, s.currentLoadRps - s.capacityRps);
        s.utilizationPct = Math.min(130, Math.round((s.currentLoadRps / s.capacityRps) * 100));
      }
    }
  }

  servedRps = Math.round(servedRps);
  failedRps = Math.round(failedRps);
  const failedPct = effectiveIncomingRps > 0 ? Math.min(100, Math.round((failedRps / effectiveIncomingRps) * 100)) : 0;
  const crossAzPct = effectiveIncomingRps > 0 ? Math.round((crossAzRps / effectiveIncomingRps) * 100) : 0;

  // AWS Cross-AZ Data Transfer Tax: $0.01/GB out + $0.01/GB in = $0.02/GB round-trip
  const secPerMonth = 30 * 24 * 3600;
  const gbPerReq = prev.config.avgPayloadKb / (1024 * 1024);
  const monthlyCrossAzGb = crossAzRps * secPerMonth * gbPerReq;
  const monthlyCrossAzCost = monthlyCrossAzGb * 0.02;

  const baselineCrossAzCost = effectiveIncomingRps * (2 / 3) * secPerMonth * gbPerReq * 0.02;
  const monthlyCrossAzSavings = Math.max(0, baselineCrossAzCost - monthlyCrossAzCost);

  // p95 latency rises steeply above 80% utilization or during failures
  const maxUtil = Math.max(0, ...servers.filter((s) => s.status === "healthy").map((s) => s.utilizationPct));
  const p95LatencyMs = Math.round(
    22 +
      (crossAzPct / 100) * 8 +
      (maxUtil > 80 ? (maxUtil - 80) * 14 : maxUtil * 0.25) +
      failedPct * 9
  );

  const history =
    dtSec > 0
      ? [
          ...prev.history,
          {
            timeSec,
            servedRps,
            p95Ms: p95LatencyMs,
            failedRps,
          },
        ].slice(-60)
      : prev.history;

  return {
    ...prev,
    timeSec,
    servers,
    effectiveIncomingRps,
    servedRps,
    failedRps,
    failedPct,
    p95LatencyMs,
    crossAzPct,
    monthlyCrossAzCost,
    monthlyCrossAzSavings,
    spikeTicksRemaining,
    events,
    nextEventId,
    history,
  };
}
