/**
 * Pure-TypeScript deterministic simulation engine for LLM Prompt Caching
 * & Prefix Invalidation (Claude 3.7 Sonnet, GPT-4o, Gemini 2.5 Pro).
 */

export type CacheProviderId = "claude-3-7" | "gpt-4o" | "gemini-2-5-pro";
export type PrefixOrder = "stable-first" | "dynamic-first";

export interface CacheProviderSpec {
  id: CacheProviderId;
  name: string;
  uncachedPer1M: number;
  writePer1M: number;
  readPer1M: number;
  ttlSec: number;
  discountPct: number;
}

export const CACHE_PROVIDERS: Record<CacheProviderId, CacheProviderSpec> = {
  "claude-3-7": {
    id: "claude-3-7",
    name: "Claude 3.7 Sonnet",
    uncachedPer1M: 3.0,
    writePer1M: 3.75,
    readPer1M: 0.3,
    ttlSec: 300,
    discountPct: 90,
  },
  "gpt-4o": {
    id: "gpt-4o",
    name: "GPT-4o",
    uncachedPer1M: 2.5,
    writePer1M: 2.5,
    readPer1M: 1.25,
    ttlSec: 600,
    discountPct: 50,
  },
  "gemini-2-5-pro": {
    id: "gemini-2-5-pro",
    name: "Gemini 2.5 Pro",
    uncachedPer1M: 1.25,
    writePer1M: 1.25,
    readPer1M: 0.3125,
    ttlSec: 300,
    discountPct: 75,
  },
};

export interface PromptCacheConfig {
  provider: CacheProviderId;
  prefixTokens: number; // e.g. 12000 (system + tools + RAG docs)
  userTokens: number; // e.g. 800
  requestsPerMin: number; // e.g. 24 req/min
  prefixOrder: PrefixOrder;
  ttlSec: number; // simulated TTL (seconds)
}

export interface PromptCacheEvent {
  id: number;
  timeSec: number;
  kind: "info" | "warn" | "error" | "success";
  text: string;
}

export interface PromptCacheHistoryPoint {
  timeSec: number;
  hitRatePct: number;
  effectivePer1M: number;
  missesThisTick: number;
}

export interface PromptCacheSimState {
  timeSec: number;
  config: PromptCacheConfig;
  cacheWarm: boolean;
  ttlRemainingSec: number;
  totalRequests: number;
  cacheHits: number;
  cacheWrites: number;
  cacheMissesDynamic: number;
  invalidations: number;
  lastOutcome: "hit" | "write" | "miss-dynamic" | "idle";
  recentHitRatePct: number;
  effectiveInputPer1M: number;
  monthlyCachedCost: number;
  monthlyUncachedCost: number;
  monthlySavings: number;
  ttftMs: number;
  burstTicksRemaining: number;
  requestAccumulator: number;
  events: PromptCacheEvent[];
  nextEventId: number;
  history: PromptCacheHistoryPoint[];
}

export const DEFAULT_PROMPT_CACHE_CONFIG: PromptCacheConfig = {
  provider: "claude-3-7",
  prefixTokens: 16000,
  userTokens: 800,
  requestsPerMin: 30,
  prefixOrder: "stable-first",
  ttlSec: 30, // compressed interactive TTL window (represents 5 min in real time)
};

function pushEvent(
  events: PromptCacheEvent[],
  nextId: number,
  timeSec: number,
  kind: PromptCacheEvent["kind"],
  text: string
): { events: PromptCacheEvent[]; nextId: number } {
  return {
    events: [{ id: nextId, timeSec, kind, text }, ...events].slice(0, 14),
    nextId: nextId + 1,
  };
}

export function computeMonthlyCacheEconomics(
  config: PromptCacheConfig,
  hitRateFrac: number
): {
  effectiveInputPer1M: number;
  monthlyCachedCost: number;
  monthlyUncachedCost: number;
  monthlySavings: number;
  ttftMs: number;
} {
  const spec = CACHE_PROVIDERS[config.provider];
  const monthlyReqs = config.requestsPerMin * 60 * 24 * 30;
  const totalTokPerReq = config.prefixTokens + config.userTokens;
  const monthlyTotalTokensM = (monthlyReqs * totalTokPerReq) / 1_000_000;
  const monthlyUncachedCost = monthlyTotalTokensM * spec.uncachedPer1M;

  const prefixM = (monthlyReqs * config.prefixTokens) / 1_000_000;
  const userM = (monthlyReqs * config.userTokens) / 1_000_000;

  const clampedHit = Math.max(0, Math.min(1, hitRateFrac));
  const prefixCost =
    prefixM * clampedHit * spec.readPer1M +
    prefixM * (1 - clampedHit) * spec.writePer1M;
  const userCost = userM * spec.uncachedPer1M;
  const monthlyCachedCost = prefixCost + userCost;

  const effectiveInputPer1M =
    monthlyTotalTokensM > 0 ? monthlyCachedCost / monthlyTotalTokensM : spec.uncachedPer1M;

  // TTFT: prefilling 16k tokens takes ~850ms uncached vs ~160ms on a warm KV prefix hit
  const uncachedTtft = 140 + (config.prefixTokens / 1000) * 44;
  const cachedTtft = 120 + (config.userTokens / 1000) * 35;
  const ttftMs = Math.round(cachedTtft * clampedHit + uncachedTtft * (1 - clampedHit));

  return {
    effectiveInputPer1M,
    monthlyCachedCost,
    monthlyUncachedCost,
    monthlySavings: monthlyUncachedCost - monthlyCachedCost,
    ttftMs,
  };
}

export function createPromptCacheState(
  config: PromptCacheConfig = DEFAULT_PROMPT_CACHE_CONFIG
): PromptCacheSimState {
  const initialHitFrac = config.prefixOrder === "stable-first" ? 0.92 : 0;
  const econ = computeMonthlyCacheEconomics(config, initialHitFrac);
  return {
    timeSec: 0,
    config: { ...config },
    cacheWarm: false,
    ttlRemainingSec: 0,
    totalRequests: 0,
    cacheHits: 0,
    cacheWrites: 0,
    cacheMissesDynamic: 0,
    invalidations: 0,
    lastOutcome: "idle",
    recentHitRatePct: 0,
    ...econ,
    burstTicksRemaining: 0,
    requestAccumulator: 0.6,
    events: [
      {
        id: 1,
        timeSec: 0,
        kind: "info",
        text: `Prompt cache initialized for ${CACHE_PROVIDERS[config.provider].name} (${(config.prefixTokens / 1000).toFixed(0)}k prefix tokens).`,
      },
    ],
    nextEventId: 2,
    history: [],
  };
}

export function invalidatePrefix(state: PromptCacheSimState): PromptCacheSimState {
  const { events, nextId } = pushEvent(
    state.events,
    state.nextEventId,
    state.timeSec,
    "error",
    `System prompt edited — KV prefix hash changed! Next request pays +${Math.round(((CACHE_PROVIDERS[state.config.provider].writePer1M / CACHE_PROVIDERS[state.config.provider].uncachedPer1M) - 1) * 100)}% write cost.`
  );
  return {
    ...state,
    cacheWarm: false,
    ttlRemainingSec: 0,
    invalidations: state.invalidations + 1,
    lastOutcome: "write",
    events,
    nextEventId: nextId,
  };
}

export function triggerPromptBurst(state: PromptCacheSimState): PromptCacheSimState {
  const { events, nextId } = pushEvent(
    state.events,
    state.nextEventId,
    state.timeSec,
    "info",
    `Traffic burst ×3 triggered — sending rapid agent turns against ${(state.config.prefixTokens / 1000).toFixed(0)}k prefix.`
  );
  return {
    ...state,
    burstTicksRemaining: 10,
    events,
    nextEventId: nextId,
  };
}

export function stepPromptCacheSim(
  prev: PromptCacheSimState,
  dtSec = 1
): PromptCacheSimState {
  const timeSec = +(prev.timeSec + dtSec).toFixed(2);
  let events = prev.events;
  let nextEventId = prev.nextEventId;
  let cacheWarm = prev.cacheWarm;
  let ttlRemainingSec = Math.max(0, prev.ttlRemainingSec - dtSec);

  // Check TTL expiry
  if (cacheWarm && ttlRemainingSec <= 0) {
    cacheWarm = false;
    const pushed = pushEvent(
      events,
      nextEventId,
      timeSec,
      "warn",
      `Prefix cache TTL expired (${prev.config.ttlSec}s idle window) — KV blocks evicted from GPU memory.`
    );
    events = pushed.events;
    nextEventId = pushed.nextId;
  }

  const burstMult = prev.burstTicksRemaining > 0 ? 3 : 1;
  const burstTicksRemaining = Math.max(0, prev.burstTicksRemaining - 1);

  // Convert requests/min into simulated requests per tick (accelerated so user sees steady flow)
  const reqsPerSec = (prev.config.requestsPerMin / 60) * burstMult;
  // Minimum visual cadence so even low-traffic settings fire requests periodically
  const acc = prev.requestAccumulator + reqsPerSec * dtSec * 2.4;
  const fired = Math.floor(acc);
  const requestAccumulator = acc - fired;

  let totalRequests = prev.totalRequests;
  let cacheHits = prev.cacheHits;
  let cacheWrites = prev.cacheWrites;
  let cacheMissesDynamic = prev.cacheMissesDynamic;
  let lastOutcome: PromptCacheSimState["lastOutcome"] = prev.lastOutcome;
  let missesThisTick = 0;

  const spec = CACHE_PROVIDERS[prev.config.provider];

  for (let i = 0; i < fired; i++) {
    totalRequests++;
    if (prev.config.prefixOrder === "dynamic-first") {
      // Dynamic timestamp/user_id at token 0 busts the prefix on every single call
      cacheMissesDynamic++;
      cacheWrites++;
      missesThisTick++;
      cacheWarm = false;
      ttlRemainingSec = 0;
      lastOutcome = "miss-dynamic";
      if (cacheMissesDynamic === 1 || cacheMissesDynamic % 6 === 0) {
        const pushed = pushEvent(
          events,
          nextEventId,
          timeSec,
          "error",
          `Prefix MISS — dynamic token at position 0 busted cache; paid $${spec.writePer1M.toFixed(2)}/1M instead of $${spec.readPer1M.toFixed(2)}/1M.`
        );
        events = pushed.events;
        nextEventId = pushed.nextId;
      }
    } else if (cacheWarm) {
      cacheHits++;
      ttlRemainingSec = prev.config.ttlSec; // sliding TTL refresh on hit
      lastOutcome = "hit";
      if (cacheHits === 1 || cacheHits % 10 === 0) {
        const pushed = pushEvent(
          events,
          nextEventId,
          timeSec,
          "success",
          `Cache HIT #${cacheHits} — reused ${(prev.config.prefixTokens / 1000).toFixed(0)}k prefix at ${spec.discountPct}% discount.`
        );
        events = pushed.events;
        nextEventId = pushed.nextId;
      }
    } else {
      cacheWrites++;
      missesThisTick++;
      cacheWarm = true;
      ttlRemainingSec = prev.config.ttlSec;
      lastOutcome = "write";
      const pushed = pushEvent(
        events,
        nextEventId,
        timeSec,
        "warn",
        `Cold cache WRITE — populated ${(prev.config.prefixTokens / 1000).toFixed(0)}k KV prefix (TTL ${prev.config.ttlSec}s).`
      );
      events = pushed.events;
      nextEventId = pushed.nextId;
    }
  }

  const hitRateFrac = totalRequests > 0 ? cacheHits / totalRequests : prev.config.prefixOrder === "stable-first" ? 0.9 : 0;
  const recentHitRatePct = totalRequests > 0 ? Math.round((cacheHits / totalRequests) * 100) : 0;
  const econ = computeMonthlyCacheEconomics(prev.config, hitRateFrac);

  const history = [
    ...prev.history,
    {
      timeSec,
      hitRatePct: recentHitRatePct,
      effectivePer1M: +econ.effectiveInputPer1M.toFixed(3),
      missesThisTick,
    },
  ].slice(-60);

  return {
    ...prev,
    timeSec,
    cacheWarm,
    ttlRemainingSec,
    totalRequests,
    cacheHits,
    cacheWrites,
    cacheMissesDynamic,
    lastOutcome,
    recentHitRatePct,
    ...econ,
    burstTicksRemaining,
    requestAccumulator,
    events,
    nextEventId,
    history,
  };
}
