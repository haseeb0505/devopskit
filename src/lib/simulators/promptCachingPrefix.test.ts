import test from "node:test";
import assert from "node:assert/strict";
import {
  createPromptCacheState,
  stepPromptCacheSim,
  invalidatePrefix,
  DEFAULT_PROMPT_CACHE_CONFIG,
  // @ts-expect-error Node --experimental-strip-types ESM import compatibility
} from "./promptCachingPrefix.ts";

test("stable-first prefix achieves high cache hit rate and substantial monthly savings on Claude 3.7", () => {
  let sim = createPromptCacheState({
    ...DEFAULT_PROMPT_CACHE_CONFIG,
    provider: "claude-3-7",
    prefixOrder: "stable-first",
    requestsPerMin: 60,
  });
  for (let i = 0; i < 20; i++) {
    sim = stepPromptCacheSim(sim, 1);
  }
  assert.ok(sim.cacheHits > 30, `Expected >30 cache hits, got ${sim.cacheHits}`);
  assert.ok(sim.recentHitRatePct >= 90, `Expected >=90% hit rate, got ${sim.recentHitRatePct}%`);
  assert.ok(sim.monthlySavings > 500, `Expected >$500/mo savings, got $${sim.monthlySavings}`);
});

test("dynamic-first prefix causes 0% hit rate and higher cost than uncached due to Claude write surcharge", () => {
  let sim = createPromptCacheState({
    ...DEFAULT_PROMPT_CACHE_CONFIG,
    provider: "claude-3-7",
    prefixOrder: "dynamic-first",
    requestsPerMin: 40,
  });
  for (let i = 0; i < 15; i++) {
    sim = stepPromptCacheSim(sim, 1);
  }
  assert.equal(sim.cacheHits, 0);
  assert.equal(sim.recentHitRatePct, 0);
  assert.ok(sim.monthlySavings < 0, `Expected negative savings (write surcharge loss), got $${sim.monthlySavings}`);
});

test("invalidatePrefix clears warm cache and forces a new write on the next request", () => {
  let sim = createPromptCacheState({
    ...DEFAULT_PROMPT_CACHE_CONFIG,
    requestsPerMin: 60,
  });
  sim = stepPromptCacheSim(sim, 1);
  assert.equal(sim.cacheWarm, true);
  const writesBefore = sim.cacheWrites;

  sim = invalidatePrefix(sim);
  assert.equal(sim.cacheWarm, false);
  sim = stepPromptCacheSim(sim, 1);
  assert.ok(sim.cacheWrites > writesBefore, "Expected a new cache write after invalidation");
});
