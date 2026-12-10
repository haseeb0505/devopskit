import test from "node:test";
import assert from "node:assert/strict";
import {
  POPULAR_MODELS,
  GPUS,
  calculateVllmRequirements,
  buildQuantizationTable,
  getFeasibleModelGpuPairs,
  getModelById,
  getGpuById,
  // @ts-expect-error TypeScript path alias extension compatibility
} from "./vllmHardware.ts";

test("catalog has 12 models and 8 GPUs with valid specs", () => {
  assert.equal(POPULAR_MODELS.length, 12);
  assert.equal(GPUS.length, 8);
  for (const m of POPULAR_MODELS) {
    assert.ok(m.parametersB > 0 && m.activeParametersB > 0 && m.activeParametersB <= m.parametersB);
    assert.ok(m.numLayers > 0 && m.maxContextWindow >= 32768);
  }
  for (const g of GPUS) {
    assert.ok(g.vramGiB >= 24 && g.memoryBandwidthTBps > 0 && g.hourlyRateOnDemand > 0);
  }
});

test("MoE active parameters yield realistic decode throughput for Qwen3 30B-A3B on RTX 5090", () => {
  const res = calculateVllmRequirements({
    modelId: "qwen3-30b-a3b",
    precision: "awq-4bit",
    contextWindow: 16384,
    concurrency: 1,
    gpuId: "rtx-5090",
    tensorParallel: 1,
    kvCacheQuantization: "fp8",
    vllmCacheFraction: 0.9,
  });
  assert.equal(res.isOOM, false);
  assert.ok(res.estimatedTokensPerSec > 100, `Expected >100 tok/s, got ${res.estimatedTokensPerSec}`);
});

test("DeepSeek R1 671B MLA KV cache fits on 8x H200 in FP8 and is infeasible on RTX 4090", () => {
  const r1 = getModelById("deepseek-r1-671b")!;
  const h200 = getGpuById("h200-141gb")!;
  const rtx4090 = getGpuById("rtx-4090")!;

  const h200Rows = buildQuantizationTable(r1, h200);
  const fp8Row = h200Rows.find((r) => r.precision === "fp8")!;
  assert.equal(fp8Row.minGpus, 8);

  const rtxRows = buildQuantizationTable(r1, rtx4090);
  assert.equal(rtxRows.every((r) => r.minGpus === null), true);
});

test("getFeasibleModelGpuPairs excludes impossible combinations and keeps feasible ones", () => {
  const pairs = getFeasibleModelGpuPairs();
  assert.ok(pairs.length >= 80 && pairs.length < 12 * 8);
  assert.equal(
    pairs.some((p) => p.model.id === "deepseek-r1-671b" && p.gpu.id === "rtx-4090"),
    false
  );
  assert.equal(
    pairs.some((p) => p.model.id === "llama-3.3-70b" && p.gpu.id === "h200-141gb"),
    true
  );
});
