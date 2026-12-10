import {
  getGpuById,
  getModelById,
  kvBytesPerToken,
  weightsGiB,
  type PrecisionFormat,
  // @ts-expect-error Node --experimental-strip-types ESM import compatibility
} from "../calculators/vllmHardware.ts";

export type BatchingMode = "continuous" | "static";

export interface KvSimConfig {
  modelId: string;
  gpuId: string;
  precision: PrecisionFormat;
  kvQuant: "fp16" | "fp8";
  tensorParallel: number;
  batchingMode: BatchingMode;
  maxBatchSize: number;
  arrivalRateRps: number;
  avgPromptTokens: number;
  avgOutputTokens: number;
}

export interface SimRequest {
  id: number;
  colorIndex: number;
  promptTokens: number;
  targetOutputTokens: number;
  generatedTokens: number;
  arrivedAt: number;
  startedAt: number | null;
  finishedAt: number | null;
  /** In static batching, finished requests stay parked holding KV blocks until the whole batch completes */
  parked: boolean;
  preemptCount: number;
}

export interface KvBlockCell {
  kind: "weight" | "kv" | "wasted" | "free";
  requestId?: number;
  colorIndex?: number;
}

export interface KvSimMetrics {
  totalVramGiB: number;
  weightsGiB: number;
  cudaOverheadGiB: number;
  kvBudgetGiB: number;
  kvUsedGiB: number;
  kvWastedGiB: number;
  kvUtilizationPct: number;
  aggregateTokPerSec: number;
  perStreamTokPerSec: number;
  hourlyGpuCost: number;
  costPer1MOutputTokens: number;
  avgTtftSec: number;
  completedCount: number;
  preemptionCount: number;
  totalOutputTokens: number;
  isOomConfig: boolean;
  blockCountTotal: number;
  weightBlocks: number;
  kvBlocksAvailable: number;
  kvBlocksUsed: number;
  kvBlocksWasted: number;
  tokensPerBlock: number;
}

export interface SimEvent {
  id: number;
  timeSec: number;
  kind: "info" | "warn" | "error" | "success";
  text: string;
}

export interface KvSimState {
  config: KvSimConfig;
  timeSec: number;
  seed: number;
  nextRequestId: number;
  arrivalAccumulator: number;
  running: SimRequest[];
  queue: SimRequest[];
  completedCount: number;
  preemptionCount: number;
  totalOutputTokens: number;
  ttftSumSec: number;
  ttftSamples: number;
  lastPreemptAt: number;
  /** Recent 60 ticks for multi-series chart */
  throughputHistory: number[];
  costHistory: number[];
  preemptTickHistory: number[];
  /** Live "What just happened" event log */
  events: SimEvent[];
  nextEventId: number;
}

const TOTAL_VISUAL_BLOCKS = 96;

/** Simple deterministic LCG so simulations and tests are 100% reproducible */
function nextRand(seed: number): [number, number] {
  const next = (seed * 1664525 + 1013904223) >>> 0;
  return [next / 0x100000000, next];
}

export function deriveHardwareBudget(config: KvSimConfig) {
  const model = getModelById(config.modelId) ?? getModelById("llama-3.3-70b")!;
  const gpu = getGpuById(config.gpuId) ?? getGpuById("h100-80gb")!;
  const totalVramGiB = gpu.vramGiB * config.tensorParallel;
  const wGiB = weightsGiB(model.parametersB, config.precision);
  const activeWGiB = weightsGiB(model.activeParametersB, config.precision);
  const cudaOverheadGiB = 2.0 * config.tensorParallel;
  const usableVramGiB = totalVramGiB * 0.92;
  const kvBudgetGiB = Math.max(0, usableVramGiB - wGiB - cudaOverheadGiB);
  const bytesPerTok = kvBytesPerToken(model, config.kvQuant);
  const maxKvTokens = bytesPerTok > 0 ? Math.floor((kvBudgetGiB * (1024 ** 3)) / bytesPerTok) : 0;

  const weightBlocks = Math.min(
    TOTAL_VISUAL_BLOCKS,
    Math.max(4, Math.round(((wGiB + cudaOverheadGiB) / totalVramGiB) * TOTAL_VISUAL_BLOCKS))
  );
  const kvBlocksAvailable = Math.max(0, TOTAL_VISUAL_BLOCKS - weightBlocks);
  const tokensPerBlock = kvBlocksAvailable > 0 ? Math.max(256, Math.floor(maxKvTokens / kvBlocksAvailable)) : 1024;

  // Single-stream memory-bandwidth-bound decode tok/s
  const tpEff = config.tensorParallel === 1 ? 0.68 : config.tensorParallel === 2 ? 0.62 : 0.54;
  const singleStreamTokPerSec = Math.max(
    5,
    (gpu.memoryBandwidthTBps * 1024 * config.tensorParallel * tpEff) / Math.max(activeWGiB, 0.8)
  );
  const hourlyGpuCost = gpu.hourlyRateOnDemand * config.tensorParallel;

  return {
    model,
    gpu,
    totalVramGiB,
    weightsGiB: wGiB,
    cudaOverheadGiB,
    kvBudgetGiB,
    bytesPerTok,
    maxKvTokens,
    weightBlocks,
    kvBlocksAvailable,
    tokensPerBlock,
    singleStreamTokPerSec,
    hourlyGpuCost,
    isOomConfig: kvBudgetGiB <= 0.5,
  };
}

/**
 * Decode throughput scales sub-linearly with active batch size as the GPU shifts
 * from memory-bandwidth-bound (batch=1) toward compute-bound (batch>=32).
 */
export function batchThroughput(singleStreamTokPerSec: number, activeDecodingCount: number) {
  if (activeDecodingCount <= 0) return { aggregate: 0, perStream: 0 };
  // Per-stream speed degrades gradually with batch size while aggregate throughput climbs
  const efficiency = 1 / (1 + 0.045 * (activeDecodingCount - 1));
  const perStream = singleStreamTokPerSec * efficiency;
  const aggregate = perStream * activeDecodingCount;
  return { aggregate, perStream };
}

export function createKvSimState(config: KvSimConfig, seed = 42): KvSimState {
  return {
    config,
    timeSec: 0,
    seed,
    nextRequestId: 1,
    arrivalAccumulator: 0,
    running: [],
    queue: [],
    completedCount: 0,
    preemptionCount: 0,
    totalOutputTokens: 0,
    ttftSumSec: 0,
    ttftSamples: 0,
    lastPreemptAt: -10,
    throughputHistory: [],
    costHistory: [],
    preemptTickHistory: [],
    events: [
      {
        id: 1,
        timeSec: 0,
        kind: "info",
        text: `Initialized ${config.tensorParallel}× ${config.gpuId} (${config.batchingMode} batching, ${config.kvQuant.toUpperCase()} KV)`,
      },
    ],
    nextEventId: 2,
  };
}

function makeRequest(state: KvSimState, now: number): { req: SimRequest; seed: number } {
  const [r1, s1] = nextRand(state.seed);
  const [r2, s2] = nextRand(s1);
  // Spread lengths from 0.45x to 1.65x so static-batching stragglers are visible
  const promptTokens = Math.max(256, Math.round(state.config.avgPromptTokens * (0.5 + r1 * 1.0)));
  const targetOutputTokens = Math.max(64, Math.round(state.config.avgOutputTokens * (0.45 + r2 * 1.2)));
  return {
    req: {
      id: state.nextRequestId,
      colorIndex: (state.nextRequestId - 1) % 8,
      promptTokens,
      targetOutputTokens,
      generatedTokens: 0,
      arrivedAt: now,
      startedAt: null,
      finishedAt: null,
      parked: false,
      preemptCount: 0,
    },
    seed: s2,
  };
}

export function injectTrafficSpike(state: KvSimState, count = 12): KvSimState {
  let seed = state.seed;
  let nextId = state.nextRequestId;
  const added: SimRequest[] = [];
  for (let i = 0; i < count; i++) {
    const tmp = { ...state, seed, nextRequestId: nextId };
    const { req, seed: nextSeed } = makeRequest(tmp, state.timeSec);
    added.push(req);
    seed = nextSeed;
    nextId++;
  }
  return {
    ...state,
    seed,
    nextRequestId: nextId,
    queue: [...state.queue, ...added],
    events: [
      {
        id: state.nextEventId,
        timeSec: state.timeSec,
        kind: "warn" as const,
        text: `Traffic spike: +${count} requests entered queue (${state.queue.length + count} queued)`,
      },
      ...state.events,
    ].slice(0, 14),
    nextEventId: state.nextEventId + 1,
  };
}

function requestTokens(req: SimRequest): number {
  return req.promptTokens + Math.floor(req.generatedTokens);
}

export function stepKvSim(prev: KvSimState, dtSec: number): KvSimState {
  const hw = deriveHardwareBudget(prev.config);
  const timeSec = prev.timeSec + dtSec;
  if (hw.isOomConfig) {
    return { ...prev, timeSec };
  }

  let seed = prev.seed;
  let nextRequestId = prev.nextRequestId;
  let arrivalAccumulator = prev.arrivalAccumulator + prev.config.arrivalRateRps * dtSec;
  const queue = prev.queue.map((r) => ({ ...r }));
  let running = prev.running.map((r) => ({ ...r }));
  let completedCount = prev.completedCount;
  let preemptionCount = prev.preemptionCount;
  let totalOutputTokens = prev.totalOutputTokens;
  let ttftSumSec = prev.ttftSumSec;
  let ttftSamples = prev.ttftSamples;
  let lastPreemptAt = prev.lastPreemptAt;
  const events = [...prev.events];
  let nextEventId = prev.nextEventId;
  let preemptedThisTick = 0;

  const pushEvent = (kind: SimEvent["kind"], text: string) => {
    events.unshift({ id: nextEventId++, timeSec, kind, text });
  };

  // 1. Spawn new incoming requests into queue (cap queue at 60 to avoid unbounded growth)
  while (arrivalAccumulator >= 1 && queue.length < 60) {
    arrivalAccumulator -= 1;
    const { req, seed: nextSeed } = makeRequest({ ...prev, seed, nextRequestId }, timeSec);
    seed = nextSeed;
    nextRequestId++;
    queue.push(req);
  }

  // 2. Admit queued requests into running batch
  const usedTokensNow = () => running.reduce((acc, r) => acc + requestTokens(r), 0);

  const canAdmit =
    prev.config.batchingMode === "continuous"
      ? true
      : running.length === 0; // static batching waits until entire batch drains

  if (canAdmit) {
    while (queue.length > 0 && running.length < prev.config.maxBatchSize) {
      const candidate = queue[0];
      // Require enough KV room for candidate's prompt + 128 tokens headroom
      if (usedTokensNow() + candidate.promptTokens + 128 <= hw.maxKvTokens) {
        queue.shift();
        candidate.startedAt = timeSec;
        ttftSumSec += Math.max(0.05, timeSec - candidate.arrivedAt);
        ttftSamples++;
        running.push(candidate);
      } else {
        break;
      }
    }
  }

  // 3. Advance decoding for all active (non-parked) requests
  const activeDecoding = running.filter((r) => !r.parked);
  const { aggregate, perStream } = batchThroughput(hw.singleStreamTokPerSec, activeDecoding.length);
  const tokensThisTick = perStream * dtSec;

  for (const r of activeDecoding) {
    const before = r.generatedTokens;
    r.generatedTokens = Math.min(r.targetOutputTokens, r.generatedTokens + tokensThisTick);
    totalOutputTokens += r.generatedTokens - before;
    if (r.generatedTokens >= r.targetOutputTokens) {
      r.finishedAt = timeSec;
      r.parked = true;
    }
  }

  // 4. Release finished requests
  if (prev.config.batchingMode === "continuous") {
    const finished = running.filter((r) => r.parked);
    completedCount += finished.length;
    running = running.filter((r) => !r.parked);
    if (finished.length >= 2) {
      pushEvent("success", `${finished.length} requests finished — KV blocks immediately freed for next batch`);
    }
  } else {
    // Static batching only frees KV blocks once EVERY request in the batch finishes
    if (running.length > 0 && running.every((r) => r.parked)) {
      pushEvent("info", `Static batch of ${running.length} drained — releasing all parked KV blocks`);
      completedCount += running.length;
      running = [];
    }
  }

  // 5. Memory pressure check: if growing KV cache exceeds maxKvTokens, preempt newest active request
  while (usedTokensNow() > hw.maxKvTokens && running.length > 1) {
    const victim = running.pop()!;
    victim.generatedTokens = 0; // KV discarded, must recompute on re-entry
    victim.parked = false;
    victim.startedAt = null;
    victim.preemptCount += 1;
    queue.unshift(victim);
    preemptionCount += 1;
    preemptedThisTick += 1;
    lastPreemptAt = timeSec;
    pushEvent("error", `KV cache full (100%) — preempted Req #${victim.id} back to waiting queue`);
  }

  // 6. Track rolling history (60 points)
  const costPer1M = aggregate > 1 ? ((hw.hourlyGpuCost / 3600) / aggregate) * 1_000_000 : 0;
  const throughputHistory = [...prev.throughputHistory, Math.round(aggregate)].slice(-60);
  const costHistory = [...prev.costHistory, Number(costPer1M.toFixed(2))].slice(-60);
  const preemptTickHistory = [...prev.preemptTickHistory, preemptedThisTick].slice(-60);

  return {
    config: prev.config,
    timeSec,
    seed,
    nextRequestId,
    arrivalAccumulator,
    running,
    queue,
    completedCount,
    preemptionCount,
    totalOutputTokens,
    ttftSumSec,
    ttftSamples,
    lastPreemptAt,
    throughputHistory,
    costHistory,
    preemptTickHistory,
    events: events.slice(0, 14),
    nextEventId,
  };
}

export function getKvSimMetrics(state: KvSimState): { metrics: KvSimMetrics; cells: KvBlockCell[] } {
  const hw = deriveHardwareBudget(state.config);
  const activeTokens = state.running
    .filter((r) => !r.parked)
    .reduce((acc, r) => acc + requestTokens(r), 0);
  const wastedTokens = state.running
    .filter((r) => r.parked)
    .reduce((acc, r) => acc + requestTokens(r), 0);

  const kvUsedGiB = (activeTokens * hw.bytesPerTok) / (1024 ** 3);
  const kvWastedGiB = (wastedTokens * hw.bytesPerTok) / (1024 ** 3);
  const kvUtilizationPct =
    hw.kvBudgetGiB > 0 ? Math.min(100, Math.round(((kvUsedGiB + kvWastedGiB) / hw.kvBudgetGiB) * 100)) : 100;

  const activeDecoding = state.running.filter((r) => !r.parked).length;
  const { aggregate, perStream } = batchThroughput(hw.singleStreamTokPerSec, activeDecoding);
  const costPer1MOutputTokens =
    aggregate > 1 ? ((hw.hourlyGpuCost / 3600) / aggregate) * 1_000_000 : 0;

  // Build 96-cell PagedAttention visual block grid
  const cells: KvBlockCell[] = [];
  for (let i = 0; i < hw.weightBlocks; i++) {
    cells.push({ kind: "weight" });
  }

  let kvBlocksUsed = 0;
  let kvBlocksWasted = 0;
  for (const req of state.running) {
    const blocks = Math.max(1, Math.round(requestTokens(req) / hw.tokensPerBlock));
    for (let b = 0; b < blocks && cells.length < TOTAL_VISUAL_BLOCKS; b++) {
      if (req.parked) {
        cells.push({ kind: "wasted", requestId: req.id, colorIndex: req.colorIndex });
        kvBlocksWasted++;
      } else {
        cells.push({ kind: "kv", requestId: req.id, colorIndex: req.colorIndex });
        kvBlocksUsed++;
      }
    }
  }
  while (cells.length < TOTAL_VISUAL_BLOCKS) {
    cells.push({ kind: "free" });
  }

  return {
    metrics: {
      totalVramGiB: hw.totalVramGiB,
      weightsGiB: parseFloat(hw.weightsGiB.toFixed(1)),
      cudaOverheadGiB: parseFloat(hw.cudaOverheadGiB.toFixed(1)),
      kvBudgetGiB: parseFloat(hw.kvBudgetGiB.toFixed(1)),
      kvUsedGiB: parseFloat(kvUsedGiB.toFixed(2)),
      kvWastedGiB: parseFloat(kvWastedGiB.toFixed(2)),
      kvUtilizationPct,
      aggregateTokPerSec: Math.round(aggregate),
      perStreamTokPerSec: Math.round(perStream),
      hourlyGpuCost: parseFloat(hw.hourlyGpuCost.toFixed(2)),
      costPer1MOutputTokens: parseFloat(costPer1MOutputTokens.toFixed(2)),
      avgTtftSec: state.ttftSamples > 0 ? parseFloat((state.ttftSumSec / state.ttftSamples).toFixed(2)) : 0,
      completedCount: state.completedCount,
      preemptionCount: state.preemptionCount,
      totalOutputTokens: Math.round(state.totalOutputTokens),
      isOomConfig: hw.isOomConfig,
      blockCountTotal: TOTAL_VISUAL_BLOCKS,
      weightBlocks: hw.weightBlocks,
      kvBlocksAvailable: hw.kvBlocksAvailable,
      kvBlocksUsed,
      kvBlocksWasted,
      tokensPerBlock: hw.tokensPerBlock,
    },
    cells,
  };
}
