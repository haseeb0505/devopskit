/**
 * Pure-TypeScript deterministic simulation engine for CDN & Cloud Egress Flow
 * (Direct AWS/GCP/Azure origin vs. CDN Edge Cache vs. Zero-Egress Cloudflare R2).
 */

export type CloudOriginId = "aws-s3" | "gcp-gcs" | "azure-blob" | "cloudflare-r2";
export type DeliveryMode = "direct-origin" | "cdn-edge" | "r2-zero-egress";

export interface OriginSpec {
  id: CloudOriginId;
  name: string;
  egressPerGb: number;
  cdnFillPerGb: number; // cost to fill external CDN from origin
  cdnDeliveryPerGb: number;
  originLatencyMs: number;
}

export const CLOUD_ORIGINS: Record<CloudOriginId, OriginSpec> = {
  "aws-s3": {
    id: "aws-s3",
    name: "AWS S3 / EC2",
    egressPerGb: 0.09,
    cdnFillPerGb: 0.085,
    cdnDeliveryPerGb: 0.055,
    originLatencyMs: 165,
  },
  "gcp-gcs": {
    id: "gcp-gcs",
    name: "GCP Cloud Storage",
    egressPerGb: 0.12,
    cdnFillPerGb: 0.08,
    cdnDeliveryPerGb: 0.06,
    originLatencyMs: 175,
  },
  "azure-blob": {
    id: "azure-blob",
    name: "Azure Blob",
    egressPerGb: 0.087,
    cdnFillPerGb: 0.08,
    cdnDeliveryPerGb: 0.055,
    originLatencyMs: 180,
  },
  "cloudflare-r2": {
    id: "cloudflare-r2",
    name: "Cloudflare R2",
    egressPerGb: 0.0,
    cdnFillPerGb: 0.0,
    cdnDeliveryPerGb: 0.0,
    originLatencyMs: 95,
  },
};

export interface CdnEgressConfig {
  origin: CloudOriginId;
  mode: DeliveryMode;
  monthlyBandwidthTb: number; // e.g., 50 TB/mo
  targetHitRatePct: number; // e.g., 85%
  originShield: boolean; // halves origin fill on misses
}

export interface CdnEvent {
  id: number;
  timeSec: number;
  kind: "info" | "warn" | "error" | "success";
  text: string;
}

export interface CdnHistoryPoint {
  timeSec: number;
  hitRatePct: number;
  monthlyBill: number;
  originMissTb: number;
}

export interface CdnEgressSimState {
  timeSec: number;
  config: CdnEgressConfig;
  currentHitRatePct: number;
  originEgressTb: number;
  edgeServedTb: number;
  monthlyBill: number;
  directOriginBaselineBill: number;
  monthlySavings: number;
  blendedLatencyMs: number;
  purgeCooldownTicks: number;
  spikeTicksRemaining: number;
  events: CdnEvent[];
  nextEventId: number;
  history: CdnHistoryPoint[];
}

export const DEFAULT_CDN_EGRESS_CONFIG: CdnEgressConfig = {
  origin: "aws-s3",
  mode: "cdn-edge",
  monthlyBandwidthTb: 50,
  targetHitRatePct: 85,
  originShield: true,
};

function pushEvent(
  events: CdnEvent[],
  nextId: number,
  timeSec: number,
  kind: CdnEvent["kind"],
  text: string
): { events: CdnEvent[]; nextId: number } {
  return {
    events: [{ id: nextId, timeSec, kind, text }, ...events].slice(0, 14),
    nextId: nextId + 1,
  };
}

export function computeEgressEconomics(
  config: CdnEgressConfig,
  liveHitRatePct: number,
  bandwidthMult = 1
): {
  originEgressTb: number;
  edgeServedTb: number;
  monthlyBill: number;
  directOriginBaselineBill: number;
  monthlySavings: number;
  blendedLatencyMs: number;
} {
  const effectiveTb = config.monthlyBandwidthTb * bandwidthMult;
  const effectiveGb = effectiveTb * 1024;
  const originSpec = CLOUD_ORIGINS[config.origin];

  // Baseline comparison: serving directly from AWS S3 (or selected hyperscaler; if R2 selected, compare vs AWS S3 $0.09/GB)
  const baselineRate = config.origin === "cloudflare-r2" ? 0.09 : originSpec.egressPerGb;
  const directOriginBaselineBill = effectiveGb * baselineRate;

  if (config.mode === "direct-origin") {
    const bill = effectiveGb * originSpec.egressPerGb;
    return {
      originEgressTb: effectiveTb,
      edgeServedTb: 0,
      monthlyBill: bill,
      directOriginBaselineBill,
      monthlySavings: directOriginBaselineBill - bill,
      blendedLatencyMs: originSpec.originLatencyMs,
    };
  }

  const hitFrac = Math.max(0, Math.min(0.99, liveHitRatePct / 100));
  const shieldFactor = config.originShield ? 0.55 : 1.0;
  const missFrac = (1 - hitFrac) * shieldFactor;
  const originEgressTb = effectiveTb * missFrac;
  const edgeServedTb = effectiveTb * hitFrac;

  if (config.mode === "r2-zero-egress" || config.origin === "cloudflare-r2") {
    // R2: $0/GB egress; only modest Class B operations (~$0.36 per 1M reads, assume ~500 KB avg object => ~2M reads/TB)
    const classBCost = effectiveTb * 2 * 0.36;
    const latency = Math.round(24 * hitFrac + 95 * (1 - hitFrac));
    return {
      originEgressTb,
      edgeServedTb,
      monthlyBill: classBCost,
      directOriginBaselineBill,
      monthlySavings: directOriginBaselineBill - classBCost,
      blendedLatencyMs: latency,
    };
  }

  // Standard CDN + cloud origin
  const originFillCost = originEgressTb * 1024 * originSpec.cdnFillPerGb;
  const edgeDeliveryCost = effectiveGb * originSpec.cdnDeliveryPerGb;
  const monthlyBill = originFillCost + edgeDeliveryCost;
  const blendedLatencyMs = Math.round(26 * hitFrac + originSpec.originLatencyMs * (1 - hitFrac));

  return {
    originEgressTb,
    edgeServedTb,
    monthlyBill,
    directOriginBaselineBill,
    monthlySavings: directOriginBaselineBill - monthlyBill,
    blendedLatencyMs,
  };
}

export function createCdnEgressState(
  config: CdnEgressConfig = DEFAULT_CDN_EGRESS_CONFIG
): CdnEgressSimState {
  const initialHit = config.mode === "direct-origin" ? 0 : config.targetHitRatePct;
  const econ = computeEgressEconomics(config, initialHit, 1);
  return {
    timeSec: 0,
    config: { ...config },
    currentHitRatePct: initialHit,
    ...econ,
    purgeCooldownTicks: 0,
    spikeTicksRemaining: 0,
    events: [
      {
        id: 1,
        timeSec: 0,
        kind: "info",
        text: `Egress flow initialized: ${config.monthlyBandwidthTb} TB/mo via ${
          config.mode === "direct-origin"
            ? `${CLOUD_ORIGINS[config.origin].name} Direct`
            : config.mode === "r2-zero-egress"
              ? "Cloudflare R2 + Edge ($0/GB egress)"
              : `Edge CDN + ${CLOUD_ORIGINS[config.origin].name}`
        }.`,
      },
    ],
    nextEventId: 2,
    history: [],
  };
}

export function purgeEdgeCache(state: CdnEgressSimState): CdnEgressSimState {
  const { events, nextId } = pushEvent(
    state.events,
    state.nextEventId,
    state.timeSec,
    "error",
    state.config.mode === "direct-origin"
      ? "No CDN layer active — 100% of traffic already hitting cloud origin!"
      : `Global edge cache PURGED! Hit rate dropped to 5% — origin egress stampede refilling PoPs.`
  );
  return {
    ...state,
    currentHitRatePct: state.config.mode === "direct-origin" ? 0 : 5,
    purgeCooldownTicks: 12,
    events,
    nextEventId: nextId,
  };
}

export function triggerViralSpike(state: CdnEgressSimState): CdnEgressSimState {
  const { events, nextId } = pushEvent(
    state.events,
    state.nextEventId,
    state.timeSec,
    "warn",
    `Viral traffic spike ×4 triggered (${state.config.monthlyBandwidthTb * 4} TB/mo equivalent rate)!`
  );
  return {
    ...state,
    spikeTicksRemaining: 10,
    events,
    nextEventId: nextId,
  };
}

export function stepCdnEgressSim(prev: CdnEgressSimState, dtSec = 1): CdnEgressSimState {
  const timeSec = +(prev.timeSec + dtSec).toFixed(2);
  let events = prev.events;
  let nextEventId = prev.nextEventId;

  const targetHit = prev.config.mode === "direct-origin" ? 0 : prev.config.targetHitRatePct;
  let currentHitRatePct = prev.currentHitRatePct;

  // Gradually warm edge cache back up toward target after a purge
  if (prev.config.mode !== "direct-origin" && currentHitRatePct < targetHit) {
    const recovery = Math.max(4, (targetHit - currentHitRatePct) * 0.24);
    currentHitRatePct = Math.min(targetHit, +(currentHitRatePct + recovery).toFixed(1));
    if (currentHitRatePct >= targetHit - 1 && prev.currentHitRatePct < targetHit - 1) {
      const pushed = pushEvent(
        events,
        nextEventId,
        timeSec,
        "success",
        `Edge PoP caches re-warmed to ${Math.round(currentHitRatePct)}% — origin egress stabilized.`
      );
      events = pushed.events;
      nextEventId = pushed.nextId;
    }
  } else if (prev.config.mode === "direct-origin") {
    currentHitRatePct = 0;
  }

  const spikeMult = prev.spikeTicksRemaining > 0 ? 4 : 1;
  const spikeTicksRemaining = Math.max(0, prev.spikeTicksRemaining - 1);
  const purgeCooldownTicks = Math.max(0, prev.purgeCooldownTicks - 1);

  const econ = computeEgressEconomics(prev.config, currentHitRatePct, spikeMult);

  const history = [
    ...prev.history,
    {
      timeSec,
      hitRatePct: Math.round(currentHitRatePct),
      monthlyBill: Math.round(econ.monthlyBill),
      originMissTb: +econ.originEgressTb.toFixed(1),
    },
  ].slice(-60);

  return {
    ...prev,
    timeSec,
    currentHitRatePct,
    ...econ,
    purgeCooldownTicks,
    spikeTicksRemaining,
    events,
    nextEventId,
    history,
  };
}
