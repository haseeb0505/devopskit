import test from "node:test";
import assert from "node:assert/strict";
import {
  createKvSimState,
  stepKvSim,
  getKvSimMetrics,
  injectTrafficSpike,
  type KvSimConfig,
  // @ts-expect-error TypeScript path alias extension compatibility
} from "./kvCacheBatching.ts";

const baseConfig: KvSimConfig = {
  modelId: "llama-3.3-70b",
  gpuId: "h100-80gb",
  precision: "awq-4bit",
  kvQuant: "fp8",
  tensorParallel: 1,
  batchingMode: "continuous",
  maxBatchSize: 16,
  arrivalRateRps: 2,
  avgPromptTokens: 2048,
  avgOutputTokens: 256,
};

test("continuous batching completes more requests than static batching under identical load", () => {
  let cont = createKvSimState({ ...baseConfig, batchingMode: "continuous" }, 7);
  let stat = createKvSimState({ ...baseConfig, batchingMode: "static" }, 7);

  for (let i = 0; i < 120; i++) {
    cont = stepKvSim(cont, 0.25);
    stat = stepKvSim(stat, 0.25);
  }

  assert.ok(cont.completedCount > stat.completedCount, `cont=${cont.completedCount} stat=${stat.completedCount}`);
  assert.ok(cont.totalOutputTokens > stat.totalOutputTokens);
});

test("static batching produces wasted parked KV blocks while waiting for stragglers", () => {
  let stat = createKvSimState({ ...baseConfig, batchingMode: "static", arrivalRateRps: 4 }, 11);
  stat = injectTrafficSpike(stat, 8);
  let sawWasted = false;
  for (let i = 0; i < 60; i++) {
    stat = stepKvSim(stat, 0.2);
    const { metrics } = getKvSimMetrics(stat);
    if (metrics.kvBlocksWasted > 0) {
      sawWasted = true;
      break;
    }
  }
  assert.equal(sawWasted, true);
});

test("memory pressure triggers KV cache preemptions when context grows beyond GPU budget", () => {
  // Tight VRAM: Qwen3 32B AWQ (~18.5 GB) on 1x RTX 4090 (24 GB) leaves ~1.5 GB KV cache
  let tight = createKvSimState(
    {
      modelId: "qwen3-32b",
      gpuId: "rtx-4090",
      precision: "awq-4bit",
      kvQuant: "fp16",
      tensorParallel: 1,
      batchingMode: "continuous",
      maxBatchSize: 24,
      arrivalRateRps: 5,
      avgPromptTokens: 2048,
      avgOutputTokens: 1500,
    },
    3
  );
  tight = injectTrafficSpike(tight, 12);
  for (let i = 0; i < 150; i++) {
    tight = stepKvSim(tight, 0.25);
  }
  const { metrics, cells } = getKvSimMetrics(tight);
  assert.equal(cells.length, 96);
  assert.ok(tight.preemptionCount > 0 || tight.queue.length > 0, "Expected queue pressure or preemptions");
  assert.ok(metrics.costPer1MOutputTokens >= 0);
});
