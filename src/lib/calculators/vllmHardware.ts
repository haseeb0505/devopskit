export interface ModelSpec {
  id: string;
  name: string;
  shortName: string;
  family: string;
  architecture: "Dense" | "MoE";
  parametersB: number; // total weights in VRAM (billions)
  activeParametersB: number; // active params per token (equals parametersB for dense)
  numLayers: number;
  hiddenSize: number;
  numAttentionHeads: number;
  numKeyValueHeads: number;
  headDim?: number; // explicit override when hiddenSize / numAttentionHeads !== headDim
  /** Optional override for non-GQA KV cache (e.g. DeepSeek MLA compressed latent cache) in bytes/token at FP16 */
  kvBytesPerTokenFp16?: number;
  maxContextWindow: number;
  defaultContextWindow: number;
  recommendedTP: number[];
  huggingfaceId: string;
  summary: string;
}

export interface GpuSpec {
  id: string;
  name: string;
  shortName: string;
  vendor: "NVIDIA" | "AMD";
  tier: "Consumer" | "Workstation" | "Data Center";
  vramGiB: number;
  memoryType: string;
  memoryBandwidthTBps: number;
  fp16Tflops: number;
  supportsNativeFp8: boolean;
  hourlyRateOnDemand: number;
  hourlyRateSpot: number;
  cloudProvider: string;
}

export const POPULAR_MODELS: ModelSpec[] = [
  {
    id: "qwen3-8b",
    name: "Qwen3 8B",
    shortName: "Qwen3 8B",
    family: "Qwen3",
    architecture: "Dense",
    parametersB: 8.2,
    activeParametersB: 8.2,
    numLayers: 36,
    hiddenSize: 4096,
    numAttentionHeads: 32,
    numKeyValueHeads: 8,
    headDim: 128,
    maxContextWindow: 131072,
    defaultContextWindow: 16384,
    recommendedTP: [1],
    huggingfaceId: "Qwen/Qwen3-8B",
    summary: "Compact 8B dense model with thinking/non-thinking modes, ideal for single consumer GPUs and high-throughput edge serving.",
  },
  {
    id: "qwen3-14b",
    name: "Qwen3 14B",
    shortName: "Qwen3 14B",
    family: "Qwen3",
    architecture: "Dense",
    parametersB: 14.8,
    activeParametersB: 14.8,
    numLayers: 40,
    hiddenSize: 5120,
    numAttentionHeads: 40,
    numKeyValueHeads: 8,
    headDim: 128,
    maxContextWindow: 131072,
    defaultContextWindow: 32768,
    recommendedTP: [1, 2],
    huggingfaceId: "Qwen/Qwen3-14B",
    summary: "Mid-sized 14.8B dense model balancing strong reasoning quality with single-GPU deployment on 24–48 GB cards.",
  },
  {
    id: "gpt-oss-20b",
    name: "gpt-oss 20B (MoE)",
    shortName: "gpt-oss 20B",
    family: "OpenAI gpt-oss",
    architecture: "MoE",
    parametersB: 21.0,
    activeParametersB: 3.6,
    numLayers: 24,
    hiddenSize: 2880,
    numAttentionHeads: 64,
    numKeyValueHeads: 8,
    headDim: 64,
    maxContextWindow: 131072,
    defaultContextWindow: 32768,
    recommendedTP: [1],
    huggingfaceId: "openai/gpt-oss-20b",
    summary: "Open-weight 21B Mixture-of-Experts model with only 3.6B active parameters per token, delivering very high tokens/sec on a single 24–32 GB GPU.",
  },
  {
    id: "mistral-small-3-24b",
    name: "Mistral Small 3 (24B)",
    shortName: "Mistral Small 3 24B",
    family: "Mistral",
    architecture: "Dense",
    parametersB: 24.0,
    activeParametersB: 24.0,
    numLayers: 40,
    hiddenSize: 5120,
    numAttentionHeads: 32,
    numKeyValueHeads: 8,
    headDim: 128,
    maxContextWindow: 131072,
    defaultContextWindow: 32768,
    recommendedTP: [1, 2],
    huggingfaceId: "mistralai/Mistral-Small-3.1-24B-Instruct-2503",
    summary: "Fast 24B dense instruction and vision-capable model tailored for low-latency serving on a single RTX 4090/5090 (4-bit) or L40S (FP8).",
  },
  {
    id: "gemma-3-27b",
    name: "Gemma 3 27B",
    shortName: "Gemma 3 27B",
    family: "Gemma 3",
    architecture: "Dense",
    parametersB: 27.4,
    activeParametersB: 27.4,
    numLayers: 62,
    hiddenSize: 5376,
    numAttentionHeads: 32,
    numKeyValueHeads: 16,
    headDim: 128,
    // 5:1 local sliding window (1024) to global attention reduces effective long-context KV growth (~1/3 of naive full-global)
    kvBytesPerTokenFp16: Math.round(2 * 62 * 16 * 128 * 2 * 0.35),
    maxContextWindow: 131072,
    defaultContextWindow: 32768,
    recommendedTP: [1, 2],
    huggingfaceId: "google/gemma-3-27b-it",
    summary: "Google's flagship 27B multimodal dense model using alternating 5:1 local-global sliding-window attention to curb KV cache memory at long contexts.",
  },
  {
    id: "qwen3-30b-a3b",
    name: "Qwen3 30B-A3B (MoE)",
    shortName: "Qwen3 30B-A3B",
    family: "Qwen3",
    architecture: "MoE",
    parametersB: 30.5,
    activeParametersB: 3.3,
    numLayers: 48,
    hiddenSize: 2048,
    numAttentionHeads: 32,
    numKeyValueHeads: 4,
    headDim: 128,
    maxContextWindow: 131072,
    defaultContextWindow: 32768,
    recommendedTP: [1, 2],
    huggingfaceId: "Qwen/Qwen3-30B-A3B",
    summary: "Ultra-fast 30.5B sparse MoE (only 3.3B active parameters and 4 KV heads) that fits on a single RTX 4090/5090 in 4-bit while generating 100+ tok/s.",
  },
  {
    id: "qwen3-32b",
    name: "Qwen3 32B",
    shortName: "Qwen3 32B",
    family: "Qwen3",
    architecture: "Dense",
    parametersB: 32.8,
    activeParametersB: 32.8,
    numLayers: 64,
    hiddenSize: 5120,
    numAttentionHeads: 64,
    numKeyValueHeads: 8,
    headDim: 128,
    maxContextWindow: 131072,
    defaultContextWindow: 32768,
    recommendedTP: [1, 2, 4],
    huggingfaceId: "Qwen/Qwen3-32B",
    summary: "High-accuracy 32.8B dense model popular for self-hosted coding and reasoning on a single 48–80 GB GPU (FP8) or 24–32 GB GPU (4-bit).",
  },
  {
    id: "llama-3.3-70b",
    name: "Llama 3.3 70B",
    shortName: "Llama 3.3 70B",
    family: "Llama 3",
    architecture: "Dense",
    parametersB: 70.6,
    activeParametersB: 70.6,
    numLayers: 80,
    hiddenSize: 8192,
    numAttentionHeads: 64,
    numKeyValueHeads: 8,
    headDim: 128,
    maxContextWindow: 131072,
    defaultContextWindow: 32768,
    recommendedTP: [1, 2, 4],
    huggingfaceId: "meta-llama/Llama-3.3-70B-Instruct",
    summary: "Battle-tested 70.6B dense workhorse with 8-head GQA. Runs comfortably on 1× H200/MI300X in FP8, 2× A100/H100 in FP8, or 2× L40S/4090 in 4-bit.",
  },
  {
    id: "llama-4-scout",
    name: "Llama 4 Scout (109B MoE)",
    shortName: "Llama 4 Scout",
    family: "Llama 4",
    architecture: "MoE",
    parametersB: 109.0,
    activeParametersB: 17.0,
    numLayers: 48,
    hiddenSize: 5120,
    numAttentionHeads: 40,
    numKeyValueHeads: 8,
    headDim: 128,
    maxContextWindow: 1048576,
    defaultContextWindow: 65536,
    recommendedTP: [1, 2, 4],
    huggingfaceId: "meta-llama/Llama-4-Scout-17B-16E-Instruct",
    summary: "Meta's 109B (17B active, 16 experts) multimodal MoE with iRoPE for ultra-long contexts. Fits on a single H100/H200/MI300X in 4-bit or 1× H200 in FP8.",
  },
  {
    id: "gpt-oss-120b",
    name: "gpt-oss 120B (MoE)",
    shortName: "gpt-oss 120B",
    family: "OpenAI gpt-oss",
    architecture: "MoE",
    parametersB: 117.0,
    activeParametersB: 5.1,
    numLayers: 36,
    hiddenSize: 2880,
    numAttentionHeads: 64,
    numKeyValueHeads: 8,
    headDim: 64,
    maxContextWindow: 131072,
    defaultContextWindow: 32768,
    recommendedTP: [1, 2, 4],
    huggingfaceId: "openai/gpt-oss-120b",
    summary: "Open-weight 117B MoE with just 5.1B active parameters and compact 64-dim KV heads, fitting on a single 80 GB H100/A100 in 4-bit (MXFP4) at high throughput.",
  },
  {
    id: "qwen3-235b-a22b",
    name: "Qwen3 235B-A22B (MoE)",
    shortName: "Qwen3 235B-A22B",
    family: "Qwen3",
    architecture: "MoE",
    parametersB: 235.0,
    activeParametersB: 22.0,
    numLayers: 94,
    hiddenSize: 4096,
    numAttentionHeads: 64,
    numKeyValueHeads: 4,
    headDim: 128,
    maxContextWindow: 131072,
    defaultContextWindow: 32768,
    recommendedTP: [2, 4, 8],
    huggingfaceId: "Qwen/Qwen3-235B-A22B",
    summary: "Flagship 235B MoE (22B active, 4 KV heads) delivering frontier reasoning on 2× H200/MI300X (4-bit) or 4× H100 (FP8).",
  },
  {
    id: "deepseek-r1-671b",
    name: "DeepSeek R1 / V3 (671B MoE)",
    shortName: "DeepSeek R1 671B",
    family: "DeepSeek",
    architecture: "MoE",
    parametersB: 671.0,
    activeParametersB: 37.0,
    numLayers: 61,
    hiddenSize: 7168,
    numAttentionHeads: 128,
    numKeyValueHeads: 128,
    headDim: 128,
    // DeepSeek MLA compresses KV cache to a 576-dim latent vector per layer (kv_lora_rank 512 + qk_rope_head_dim 64)
    kvBytesPerTokenFp16: 61 * 576 * 2,
    maxContextWindow: 131072,
    defaultContextWindow: 32768,
    recommendedTP: [4, 8],
    huggingfaceId: "deepseek-ai/DeepSeek-R1",
    summary: "671B frontier MoE (37B active) with Multi-head Latent Attention (MLA) compressing KV cache by >90%. Typically served on 8× H200/H100 (FP8) or 4× B200/MI300X.",
  },
];

export const GPUS: GpuSpec[] = [
  {
    id: "rtx-4090",
    name: "NVIDIA RTX 4090 (24GB)",
    shortName: "RTX 4090",
    vendor: "NVIDIA",
    tier: "Consumer",
    vramGiB: 24,
    memoryType: "GDDR6X",
    memoryBandwidthTBps: 1.01,
    fp16Tflops: 82.6,
    supportsNativeFp8: true,
    hourlyRateOnDemand: 0.69,
    hourlyRateSpot: 0.44,
    cloudProvider: "RunPod / Vast.ai",
  },
  {
    id: "rtx-5090",
    name: "NVIDIA RTX 5090 (32GB)",
    shortName: "RTX 5090",
    vendor: "NVIDIA",
    tier: "Consumer",
    vramGiB: 32,
    memoryType: "GDDR7",
    memoryBandwidthTBps: 1.79,
    fp16Tflops: 209.5,
    supportsNativeFp8: true,
    hourlyRateOnDemand: 0.79,
    hourlyRateSpot: 0.55,
    cloudProvider: "RunPod / Vast.ai",
  },
  {
    id: "l40s",
    name: "NVIDIA L40S (48GB)",
    shortName: "L40S 48GB",
    vendor: "NVIDIA",
    tier: "Workstation",
    vramGiB: 48,
    memoryType: "GDDR6",
    memoryBandwidthTBps: 0.86,
    fp16Tflops: 181.0,
    supportsNativeFp8: true,
    hourlyRateOnDemand: 1.14,
    hourlyRateSpot: 0.85,
    cloudProvider: "AWS G6e / RunPod",
  },
  {
    id: "a100-80gb",
    name: "NVIDIA A100 SXM (80GB)",
    shortName: "A100 80GB",
    vendor: "NVIDIA",
    tier: "Data Center",
    vramGiB: 80,
    memoryType: "HBM2e",
    memoryBandwidthTBps: 2.04,
    fp16Tflops: 312.0,
    supportsNativeFp8: false,
    hourlyRateOnDemand: 1.89,
    hourlyRateSpot: 1.29,
    cloudProvider: "AWS p4de / Lambda",
  },
  {
    id: "h100-80gb",
    name: "NVIDIA H100 SXM (80GB)",
    shortName: "H100 80GB",
    vendor: "NVIDIA",
    tier: "Data Center",
    vramGiB: 80,
    memoryType: "HBM3",
    memoryBandwidthTBps: 3.35,
    fp16Tflops: 989.0,
    supportsNativeFp8: true,
    hourlyRateOnDemand: 2.99,
    hourlyRateSpot: 2.1,
    cloudProvider: "AWS p5 / Lambda",
  },
  {
    id: "h200-141gb",
    name: "NVIDIA H200 SXM (141GB)",
    shortName: "H200 141GB",
    vendor: "NVIDIA",
    tier: "Data Center",
    vramGiB: 141,
    memoryType: "HBM3e",
    memoryBandwidthTBps: 4.8,
    fp16Tflops: 989.0,
    supportsNativeFp8: true,
    hourlyRateOnDemand: 3.99,
    hourlyRateSpot: 2.95,
    cloudProvider: "CoreWeave / Lambda",
  },
  {
    id: "b200-180gb",
    name: "NVIDIA B200 (180GB)",
    shortName: "B200 180GB",
    vendor: "NVIDIA",
    tier: "Data Center",
    vramGiB: 180,
    memoryType: "HBM3e",
    memoryBandwidthTBps: 8.0,
    fp16Tflops: 2250.0,
    supportsNativeFp8: true,
    hourlyRateOnDemand: 6.5,
    hourlyRateSpot: 4.9,
    cloudProvider: "CoreWeave / Nebius",
  },
  {
    id: "mi300x-192gb",
    name: "AMD Instinct MI300X (192GB)",
    shortName: "MI300X 192GB",
    vendor: "AMD",
    tier: "Data Center",
    vramGiB: 192,
    memoryType: "HBM3",
    memoryBandwidthTBps: 5.3,
    fp16Tflops: 1307.0,
    supportsNativeFp8: true,
    hourlyRateOnDemand: 2.99,
    hourlyRateSpot: 2.25,
    cloudProvider: "RunPod / Hot Aisle",
  },
];

export type PrecisionFormat = "fp16" | "fp8" | "awq-4bit" | "gptq-4bit" | "gguf-q4";

export const PRECISION_BYTES: Record<PrecisionFormat, number> = {
  fp16: 2.0,
  fp8: 1.0,
  "awq-4bit": 0.55,
  "gptq-4bit": 0.55,
  "gguf-q4": 0.58,
};

export interface VramCalculationParams {
  modelId: string;
  precision: PrecisionFormat;
  contextWindow: number;
  concurrency: number;
  gpuId: string;
  tensorParallel: number;
  kvCacheQuantization: "fp16" | "fp8";
  vllmCacheFraction: number;
}

export interface VramBreakdown {
  modelWeightsGiB: number;
  kvCachePerReqGiB: number;
  totalKvCacheGiB: number;
  cudaOverheadGiB: number;
  totalVramRequiredGiB: number;
  vramPerGpuGiB: number;
  gpuCapacityGiB: number;
  isOOM: boolean;
  maxSupportedConcurrency: number;
  estimatedTokensPerSec: number;
  monthlyGpuCostOnDemand: number;
  monthlyGpuCostSpot: number;
  apiBreakEvenTokensPerDay: number;
  recommendedFix?: {
    action: string;
    details: string;
    newVramGiB: number;
    newMaxConcurrency: number;
  };
}

export function getModelById(id: string): ModelSpec | undefined {
  return POPULAR_MODELS.find((m) => m.id === id);
}

export function getGpuById(id: string): GpuSpec | undefined {
  return GPUS.find((g) => g.id === id);
}

export function kvBytesPerToken(model: ModelSpec, kvQuant: "fp16" | "fp8"): number {
  const fp16Bytes =
    model.kvBytesPerTokenFp16 ??
    2 * model.numLayers * model.numKeyValueHeads * (model.headDim ?? model.hiddenSize / model.numAttentionHeads) * 2;
  return kvQuant === "fp8" ? fp16Bytes / 2 : fp16Bytes;
}

export function weightsGiB(parametersB: number, precision: PrecisionFormat): number {
  return (parametersB * 1e9 * PRECISION_BYTES[precision]) / (1024 ** 3);
}

export function calculateVllmRequirements(params: VramCalculationParams): VramBreakdown {
  const model = getModelById(params.modelId) ?? POPULAR_MODELS[7]; // default Llama 3.3 70B
  const gpu = getGpuById(params.gpuId) ?? GPUS[3]; // default A100 80GB

  const modelWeightsGiB = weightsGiB(model.parametersB, params.precision);
  const activeWeightsGiB = weightsGiB(model.activeParametersB, params.precision);

  const bytesPerToken = kvBytesPerToken(model, params.kvCacheQuantization);
  const kvCachePerReqGiB = (bytesPerToken * params.contextWindow) / (1024 ** 3);
  const totalKvCacheGiB = kvCachePerReqGiB * params.concurrency;

  const cudaOverheadGiB = 2.0 * params.tensorParallel;
  const totalVramRequiredGiB = modelWeightsGiB + totalKvCacheGiB + cudaOverheadGiB;

  const totalClusterVramCapacity = gpu.vramGiB * params.tensorParallel;
  const vramPerGpuGiB = totalVramRequiredGiB / params.tensorParallel;
  const isOOM = totalVramRequiredGiB > totalClusterVramCapacity * params.vllmCacheFraction;

  const availableVramForKv = Math.max(
    0,
    totalClusterVramCapacity * params.vllmCacheFraction - modelWeightsGiB - cudaOverheadGiB
  );
  const maxSupportedConcurrency = kvCachePerReqGiB > 0 ? Math.floor(availableVramForKv / kvCachePerReqGiB) : 0;

  // Bandwidth-bound autoregressive decode scales with active weights (MoE reads only active experts per token)
  const tpEfficiency = params.tensorParallel === 1 ? 0.68 : params.tensorParallel === 2 ? 0.62 : 0.54;
  const totalBandwidthGBps = gpu.memoryBandwidthTBps * 1024 * params.tensorParallel;
  const memoryPerTokenRead = Math.max(activeWeightsGiB, 0.8);
  const estimatedTokensPerSec = Math.round((totalBandwidthGBps * tpEfficiency) / memoryPerTokenRead);

  const monthlyGpuCostOnDemand = gpu.hourlyRateOnDemand * params.tensorParallel * 730;
  const monthlyGpuCostSpot = gpu.hourlyRateSpot * params.tensorParallel * 730;
  const apiBreakEvenTokensPerDay = Math.round((monthlyGpuCostOnDemand / 1.5) * (1_000_000 / 30));

  let recommendedFix: VramBreakdown["recommendedFix"] = undefined;
  if (isOOM) {
    if (params.precision === "fp16") {
      const fp8WeightsGiB = weightsGiB(model.parametersB, "fp8");
      const fp8TotalVram = fp8WeightsGiB + totalKvCacheGiB + cudaOverheadGiB;
      const clusterBudget = totalClusterVramCapacity * params.vllmCacheFraction;
      if (fp8TotalVram <= clusterBudget) {
        const remainingKv = Math.max(0, clusterBudget - fp8WeightsGiB - cudaOverheadGiB);
        const maxStreams = kvCachePerReqGiB > 0 ? Math.floor(remainingKv / kvCachePerReqGiB) : 0;
        recommendedFix = {
          action: "Switch Precision to FP8",
          details: `Reduces model weights to ${fp8WeightsGiB.toFixed(1)} GiB, bringing total cluster VRAM to ${fp8TotalVram.toFixed(1)} GiB.`,
          newVramGiB: parseFloat(fp8TotalVram.toFixed(1)),
          newMaxConcurrency: maxStreams,
        };
      }
    }

    if (!recommendedFix) {
      const nextTp = params.tensorParallel * 2;
      if (nextTp <= 8) {
        const nextCapacity = gpu.vramGiB * nextTp;
        const nextCudaOverhead = 2.0 * nextTp;
        const nextTotalVram = modelWeightsGiB + totalKvCacheGiB + nextCudaOverhead;
        if (nextTotalVram <= nextCapacity * params.vllmCacheFraction) {
          const remainingKv = Math.max(0, nextCapacity * params.vllmCacheFraction - modelWeightsGiB - nextCudaOverhead);
          const maxStreams = kvCachePerReqGiB > 0 ? Math.floor(remainingKv / kvCachePerReqGiB) : 0;
          recommendedFix = {
            action: `Scale Tensor Parallelism to TP=${nextTp}`,
            details: `Expands cluster to ${nextTp}x ${gpu.name} (${nextCapacity} GiB VRAM), fitting current workload with headroom.`,
            newVramGiB: parseFloat(nextTotalVram.toFixed(1)),
            newMaxConcurrency: maxStreams,
          };
        }
      }
    }

    if (!recommendedFix && maxSupportedConcurrency > 0) {
      recommendedFix = {
        action: `Reduce Concurrency to ${maxSupportedConcurrency} parallel streams`,
        details: `Fits within the current ${totalClusterVramCapacity} GiB capacity without changing model precision or GPU count.`,
        newVramGiB: parseFloat((modelWeightsGiB + kvCachePerReqGiB * maxSupportedConcurrency + cudaOverheadGiB).toFixed(1)),
        newMaxConcurrency: maxSupportedConcurrency,
      };
    } else if (!recommendedFix) {
      const awqWeightsGiB = weightsGiB(model.parametersB, "awq-4bit");
      const awqTotalVram = awqWeightsGiB + totalKvCacheGiB + cudaOverheadGiB;
      const clusterBudget = totalClusterVramCapacity * params.vllmCacheFraction;
      const remainingKv = Math.max(0, clusterBudget - awqWeightsGiB - cudaOverheadGiB);
      const maxStreams = kvCachePerReqGiB > 0 ? Math.floor(remainingKv / kvCachePerReqGiB) : 0;
      recommendedFix = {
        action: "Quantize weights to AWQ 4-bit",
        details: `Shrinks weights to ${awqWeightsGiB.toFixed(1)} GiB, leaving substantial VRAM headroom for KV cache.`,
        newVramGiB: parseFloat(awqTotalVram.toFixed(1)),
        newMaxConcurrency: maxStreams,
      };
    }
  }

  return {
    modelWeightsGiB: parseFloat(modelWeightsGiB.toFixed(2)),
    kvCachePerReqGiB: parseFloat(kvCachePerReqGiB.toFixed(3)),
    totalKvCacheGiB: parseFloat(totalKvCacheGiB.toFixed(2)),
    cudaOverheadGiB: parseFloat(cudaOverheadGiB.toFixed(2)),
    totalVramRequiredGiB: parseFloat(totalVramRequiredGiB.toFixed(2)),
    vramPerGpuGiB: parseFloat(vramPerGpuGiB.toFixed(2)),
    gpuCapacityGiB: totalClusterVramCapacity,
    isOOM,
    maxSupportedConcurrency,
    estimatedTokensPerSec,
    monthlyGpuCostOnDemand: Math.round(monthlyGpuCostOnDemand),
    monthlyGpuCostSpot: Math.round(monthlyGpuCostSpot),
    apiBreakEvenTokensPerDay,
    recommendedFix,
  };
}

// ── Static /vram/{model}/{gpu} Page Matrix Helpers ──

export interface QuantRow {
  precision: PrecisionFormat;
  label: string;
  notes: string;
  weightsGiB: number;
  minGpus: number | null; // null if even 8x cannot fit
  fitsSingleGpu: boolean;
  maxContextTokens: number;
  estimatedTokPerSec: number;
  hourlyOnDemand: number;
  monthlyOnDemand: number;
  monthlySpot: number;
}

const QUANT_SPECS: { precision: PrecisionFormat; label: string; notes: string }[] = [
  { precision: "fp16", label: "FP16 / BF16", notes: "Full native precision, zero quantization loss" },
  { precision: "fp8", label: "FP8 (E4M3)", notes: "Native Hopper/Ada/Blackwell/MI300X, ~2× smaller" },
  { precision: "awq-4bit", label: "AWQ / INT4", notes: "Production 4-bit vLLM quantization (~99% quality)" },
  { precision: "gguf-q4", label: "GGUF Q4_K_M", notes: "llama.cpp / Ollama 4-bit format for local serving" },
];

const TP_CANDIDATES = [1, 2, 4, 8] as const;

export function buildQuantizationTable(model: ModelSpec, gpu: GpuSpec): QuantRow[] {
  const bytesPerTok = kvBytesPerToken(model, "fp8");
  const baselineCtx = 8192;
  const baselineKvGiB = (bytesPerTok * baselineCtx) / (1024 ** 3);

  return QUANT_SPECS.map((q) => {
    const wGiB = weightsGiB(model.parametersB, q.precision);

    // Find smallest TP in [1, 2, 4, 8] that fits weights + 8k KV + 2 GiB/GPU CUDA overhead within 90% VRAM
    let minGpus: number | null = null;
    for (const tp of TP_CANDIDATES) {
      const budget = gpu.vramGiB * tp * 0.9;
      if (wGiB + baselineKvGiB + 2.0 * tp <= budget) {
        minGpus = tp;
        break;
      }
    }

    if (minGpus === null) {
      return {
        precision: q.precision,
        label: q.label,
        notes: q.notes,
        weightsGiB: parseFloat(wGiB.toFixed(1)),
        minGpus: null,
        fitsSingleGpu: false,
        maxContextTokens: 0,
        estimatedTokPerSec: 0,
        hourlyOnDemand: 0,
        monthlyOnDemand: 0,
        monthlySpot: 0,
      };
    }

    const freeForKvGiB = Math.max(0, gpu.vramGiB * minGpus * 0.9 - wGiB - 2.0 * minGpus);
    const rawMaxCtx = bytesPerTok > 0 ? Math.floor((freeForKvGiB * (1024 ** 3)) / bytesPerTok) : model.maxContextWindow;
    const maxContextTokens = Math.min(model.maxContextWindow, Math.floor(rawMaxCtx / 1024) * 1024);

    const calc = calculateVllmRequirements({
      modelId: model.id,
      precision: q.precision,
      contextWindow: baselineCtx,
      concurrency: 1,
      gpuId: gpu.id,
      tensorParallel: minGpus,
      kvCacheQuantization: "fp8",
      vllmCacheFraction: 0.9,
    });

    return {
      precision: q.precision,
      label: q.label,
      notes: q.notes,
      weightsGiB: parseFloat(wGiB.toFixed(1)),
      minGpus,
      fitsSingleGpu: minGpus === 1,
      maxContextTokens,
      estimatedTokPerSec: calc.estimatedTokensPerSec,
      hourlyOnDemand: parseFloat((gpu.hourlyRateOnDemand * minGpus).toFixed(2)),
      monthlyOnDemand: calc.monthlyGpuCostOnDemand,
      monthlySpot: calc.monthlyGpuCostSpot,
    };
  });
}

/** Only generate /vram/{model}/{gpu} pages where at least 4-bit fits on <= 8 GPUs */
export function getFeasibleModelGpuPairs(): { model: ModelSpec; gpu: GpuSpec; rows: QuantRow[] }[] {
  const pairs: { model: ModelSpec; gpu: GpuSpec; rows: QuantRow[] }[] = [];
  for (const model of POPULAR_MODELS) {
    for (const gpu of GPUS) {
      const rows = buildQuantizationTable(model, gpu);
      if (rows.some((r) => r.minGpus !== null)) {
        pairs.push({ model, gpu, rows });
      }
    }
  }
  return pairs;
}
