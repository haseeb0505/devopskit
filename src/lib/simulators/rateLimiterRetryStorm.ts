export type RateLimitAlgorithm = "token-bucket" | "sliding-window";
export type RetryPolicy = "none" | "immediate-storm" | "exponential-jitter";

export interface RateLimitSimConfig {
  algorithm: RateLimitAlgorithm;
  retryPolicy: RetryPolicy;
  incomingRps: number;
  limitRps: number;
  burstCapacity: number;
  /** Cost per 1M API Gateway + auth/WAF requests (default $3.50/1M AWS REST API GW) */
  apiGatewayCostPer1M: number;
}

export interface RequestEvent {
  id: number;
  status: "ok" | "rejected" | "retry-ok" | "retry-rejected";
  timeSec: number;
}

export interface DelayedRetry {
  dueAtSec: number;
  attempt: number;
}

export interface RateLimitSimEvent {
  id: number;
  timeSec: number;
  kind: "info" | "warn" | "error" | "success";
  text: string;
}

export interface RateLimitSimState {
  config: RateLimitSimConfig;
  timeSec: number;
  seed: number;
  nextId: number;
  spawnAcc: number;
  burstRps: number;
  /** Token bucket current tokens */
  tokens: number;
  /** Sliding window timestamps of accepted requests in last 1.0s */
  windowTimestamps: number[];
  /** Pending retries scheduled for future ticks */
  retryQueue: DelayedRetry[];
  acceptedCount: number;
  rejectedCount: number;
  retryAttemptCount: number;
  recentEvents: RequestEvent[];
  baseRpsHistory: number[];
  effectiveRpsHistory: number[];
  rejectedTickHistory: number[];
  events: RateLimitSimEvent[];
  nextEventId: number;
}

export interface RateLimitSimMetrics {
  baseRps: number;
  effectiveRps: number;
  amplificationFactor: number;
  bucketFillPct: number;
  tokensRemaining: number;
  acceptRatePct: number;
  rejectedPerSec: number;
  /** Monthly API Gateway / WAF bill burned strictly on rejected 429 requests */
  wastedMonthlyUSD: number;
  totalMonthlyApiGwUSD: number;
  queuedRetries: number;
}

function nextRand(seed: number): [number, number] {
  const next = (seed * 1664525 + 1013904223) >>> 0;
  return [next / 0x100000000, next];
}

export function createRateLimitSimState(config: RateLimitSimConfig, seed = 77): RateLimitSimState {
  return {
    config,
    timeSec: 0,
    seed,
    nextId: 1,
    spawnAcc: 0,
    burstRps: 0,
    tokens: config.burstCapacity,
    windowTimestamps: [],
    retryQueue: [],
    acceptedCount: 0,
    rejectedCount: 0,
    retryAttemptCount: 0,
    recentEvents: [],
    baseRpsHistory: [],
    effectiveRpsHistory: [],
    rejectedTickHistory: [],
    events: [
      {
        id: 1,
        timeSec: 0,
        kind: "info",
        text: `Limiter ready: ${config.algorithm} (${config.limitRps} req/s, burst ${config.burstCapacity}, retry: ${config.retryPolicy})`,
      },
    ],
    nextEventId: 2,
  };
}

export function triggerRateLimitSpike(state: RateLimitSimState, extraRps = 60): RateLimitSimState {
  return {
    ...state,
    burstRps: Math.min(200, state.burstRps + extraRps),
    events: [
      {
        id: state.nextEventId,
        timeSec: state.timeSec,
        kind: "warn" as const,
        text: `Traffic spike: +${extraRps} req/s injected (${state.config.retryPolicy} retry policy active)`,
      },
      ...state.events,
    ].slice(0, 14),
    nextEventId: state.nextEventId + 1,
  };
}

export function stepRateLimitSim(prev: RateLimitSimState, dtSec: number): RateLimitSimState {
  const timeSec = prev.timeSec + dtSec;
  const burstRps = Math.max(0, prev.burstRps - 10 * dtSec);
  const baseRps = prev.config.incomingRps + burstRps;

  // Refill token bucket or prune sliding window
  let tokens = Math.min(prev.config.burstCapacity, prev.tokens + prev.config.limitRps * dtSec);
  const windowTimestamps = prev.windowTimestamps.filter((ts) => timeSec - ts <= 1.0);

  let seed = prev.seed;
  let nextId = prev.nextId;
  let spawnAcc = prev.spawnAcc + baseRps * dtSec;
  let acceptedCount = prev.acceptedCount;
  let rejectedCount = prev.rejectedCount;
  let retryAttemptCount = prev.retryAttemptCount;
  let rejectedThisTick = 0;
  const recentEvents = [...prev.recentEvents];

  // Extract due retries from retryQueue
  const dueRetries: DelayedRetry[] = [];
  const remainingRetries: DelayedRetry[] = [];
  for (const r of prev.retryQueue) {
    if (r.dueAtSec <= timeSec) dueRetries.push(r);
    else remainingRetries.push(r);
  }

  const newFresh = Math.min(50, Math.floor(spawnAcc));
  spawnAcc -= newFresh;

  const tryAdmit = (): boolean => {
    if (prev.config.algorithm === "token-bucket") {
      if (tokens >= 1) {
        tokens -= 1;
        return true;
      }
      return false;
    }
    if (windowTimestamps.length < prev.config.limitRps) {
      windowTimestamps.push(timeSec);
      return true;
    }
    return false;
  };

  const scheduleRetry = (attempt: number) => {
    if (prev.config.retryPolicy === "none" || attempt >= 5 || remainingRetries.length >= 250) return;
    const [r, nextSeed] = nextRand(seed);
    seed = nextSeed;
    if (prev.config.retryPolicy === "immediate-storm") {
      // Immediate retry 0.1–0.2s later -> creates feedback storm!
      remainingRetries.push({ dueAtSec: timeSec + 0.12 + r * 0.08, attempt: attempt + 1 });
    } else {
      // Full jitter exponential backoff: [0, base * 2^attempt]
      const maxDelay = Math.min(8, 0.5 * 2 ** attempt);
      remainingRetries.push({ dueAtSec: timeSec + 0.25 + r * maxDelay, attempt: attempt + 1 });
    }
  };

  // Process fresh requests
  for (let i = 0; i < newFresh; i++) {
    if (tryAdmit()) {
      acceptedCount++;
      recentEvents.push({ id: nextId++, status: "ok", timeSec });
    } else {
      rejectedCount++;
      rejectedThisTick++;
      recentEvents.push({ id: nextId++, status: "rejected", timeSec });
      scheduleRetry(0);
    }
  }

  // Process due retries (cap per tick so UI stays snappy)
  const retriesToRun = dueRetries.slice(0, 80);
  for (const retry of retriesToRun) {
    retryAttemptCount++;
    if (tryAdmit()) {
      acceptedCount++;
      recentEvents.push({ id: nextId++, status: "retry-ok", timeSec });
    } else {
      rejectedCount++;
      rejectedThisTick++;
      recentEvents.push({ id: nextId++, status: "retry-rejected", timeSec });
      scheduleRetry(retry.attempt);
    }
  }

  const effectiveRps = dtSec > 0 ? Math.round((newFresh + retriesToRun.length) / dtSec) : Math.round(baseRps);
  const baseRpsHistory = [...prev.baseRpsHistory, Math.round(baseRps)].slice(-60);
  const effectiveRpsHistory = [...prev.effectiveRpsHistory, effectiveRps].slice(-60);
  const rejectedTickHistory = [...prev.rejectedTickHistory, rejectedThisTick].slice(-60);

  const events = [...prev.events];
  let nextEventId = prev.nextEventId;
  if (rejectedThisTick >= 6 && prev.config.retryPolicy === "immediate-storm") {
    events.unshift({
      id: nextEventId++,
      timeSec,
      kind: "error",
      text: `Retry storm amplifying load: ${rejectedThisTick} reqs rejected (429) — ${remainingRetries.length} retries queued`,
    });
  } else if (prev.retryQueue.length >= 10 && remainingRetries.length === 0) {
    events.unshift({
      id: nextEventId++,
      timeSec,
      kind: "success",
      text: `Retry queue fully drained — bucket recovering cleanly`,
    });
  }

  return {
    config: prev.config,
    timeSec,
    seed,
    nextId,
    spawnAcc,
    burstRps,
    tokens,
    windowTimestamps,
    retryQueue: remainingRetries,
    acceptedCount,
    rejectedCount,
    retryAttemptCount,
    recentEvents: recentEvents.slice(-48),
    baseRpsHistory,
    effectiveRpsHistory,
    rejectedTickHistory,
    events: events.slice(0, 14),
    nextEventId,
  };
}

export function getRateLimitMetrics(state: RateLimitSimState): RateLimitSimMetrics {
  const baseRps = Math.round(state.config.incomingRps + state.burstRps);
  const latestEffective =
    state.effectiveRpsHistory.length > 0
      ? state.effectiveRpsHistory[state.effectiveRpsHistory.length - 1]
      : baseRps;
  const effectiveRps = Math.max(baseRps, latestEffective);
  const amplificationFactor = baseRps > 0 ? parseFloat((effectiveRps / baseRps).toFixed(2)) : 1;

  const total = state.acceptedCount + state.rejectedCount;
  const acceptRatePct = total > 0 ? Math.round((state.acceptedCount / total) * 100) : 100;
  const rejectedPerSec = Math.max(0, effectiveRps - state.config.limitRps);

  // Projected monthly API Gateway / WAF spend on total & wasted 429 traffic
  const monthlyTotalReqs = effectiveRps * 86_400 * 30;
  const monthlyRejectedReqs = rejectedPerSec * 86_400 * 30;
  const totalMonthlyApiGwUSD = (monthlyTotalReqs / 1_000_000) * state.config.apiGatewayCostPer1M;
  const wastedMonthlyUSD = (monthlyRejectedReqs / 1_000_000) * state.config.apiGatewayCostPer1M;

  const bucketFillPct =
    state.config.algorithm === "token-bucket"
      ? Math.round((state.tokens / Math.max(1, state.config.burstCapacity)) * 100)
      : Math.max(0, Math.round(((state.config.limitRps - state.windowTimestamps.length) / Math.max(1, state.config.limitRps)) * 100));

  return {
    baseRps,
    effectiveRps,
    amplificationFactor,
    bucketFillPct,
    tokensRemaining: Math.floor(state.tokens),
    acceptRatePct,
    rejectedPerSec,
    wastedMonthlyUSD: Math.round(wastedMonthlyUSD),
    totalMonthlyApiGwUSD: Math.round(totalMonthlyApiGwUSD),
    queuedRetries: state.retryQueue.length,
  };
}
