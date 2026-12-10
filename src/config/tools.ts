import type { LucideIcon } from "lucide-react";
import {
  ArrowRightLeft,
  Box,
  Brain,
  Clock,
  Cloud,
  Cpu,
  Database,
  Globe,
  Layers,
  Lock,
  Network,
  Server,
  Sparkles,
  Terminal,
  TrendingDown,
  Zap,
} from "lucide-react";

/**
 * Single source of truth for every tool page. Homepage, navbar, sidebar,
 * footer, sitemap and the "Related tools" block all read from here.
 */

export type ToolCategory = "ai" | "cloud" | "dev";

export interface Tool {
  slug: string;
  category: ToolCategory;
  /** Card / full name */
  title: string;
  /** Compact sidebar label */
  short: string;
  /** One-line navbar / related-tools description */
  tagline: string;
  /** Homepage card description */
  description: string;
  badge: string;
  highlight: string;
  icon: LucideIcon;
  /** Slugs of topically related tools, most relevant first */
  related: string[];
  /** Paired interactive simulator slug from src/config/simulators.ts */
  simulatorSlug?: string;
  /** Show in the footer link list */
  footer?: boolean;
}

export const categories: Record<
  ToolCategory,
  { label: "AI & LLM" | "Cloud FinOps" | "Developer Utilities"; href: string }
> = {
  ai: { label: "AI & LLM", href: "/#ai-calculators" },
  cloud: { label: "Cloud FinOps", href: "/#cloud-finops" },
  dev: { label: "Developer Utilities", href: "/#developer-utilities" },
};

export const tools: Tool[] = [
  // ── AI & LLM ──
  {
    slug: "vllm-gpu-hardware-profiler",
    category: "ai",
    title: "vLLM & Self-Hosted GPU Profiler",
    short: "vLLM GPU Sizer ★",
    tagline: "VRAM, KV cache & cluster sizing",
    description:
      "Calculate VRAM requirements, GQA KV cache sizing, tokens/sec throughput, and cloud GPU breakeven for vLLM & Ollama.",
    badge: "Flagship Profiler",
    highlight: "VRAM, KV cache & GPU breakeven",
    icon: Brain,
    related: ["llm-api-cost-calculator", "prompt-caching-calculator", "deepseek-r1-vs-openai-o1-cost"],
    simulatorSlug: "llm-kv-cache-batching",
  },
  {
    slug: "gpt-4o-vs-claude-3-7-sonnet-cost",
    category: "ai",
    title: "GPT-4o vs Claude 3.7 Sonnet Cost",
    short: "GPT-4o vs Claude 3.7",
    tagline: "Prompt caching discount crossover",
    description:
      "Side-by-side cost comparison factoring in prompt caching discounts, output token pricing, and cost crossover points.",
    badge: "Head-to-Head Comparison",
    highlight: "Prompt cache crossover analysis",
    icon: ArrowRightLeft,
    related: ["llm-api-cost-calculator", "prompt-caching-calculator", "deepseek-r1-vs-openai-o1-cost"],
    simulatorSlug: "prompt-caching-prefix",
  },
  {
    slug: "deepseek-r1-vs-openai-o1-cost",
    category: "ai",
    title: "DeepSeek R1 vs OpenAI o1 Cost",
    short: "DeepSeek R1 vs o1",
    tagline: "Reasoning & thinking token pricing",
    description:
      "Compare reasoning model costs factoring in internal thinking/reasoning tokens, input context, and API rate cards.",
    badge: "Reasoning Token Modeler",
    highlight: "Thinking token cost comparison",
    icon: Cpu,
    related: ["llm-api-cost-calculator", "vllm-gpu-hardware-profiler", "ai-agent-cost-estimator"],
  },
  {
    slug: "llm-api-cost-calculator",
    category: "ai",
    title: "LLM API Cost Calculator",
    short: "LLM Costs",
    tagline: "Compare OpenAI, Gemini, Claude & DeepSeek",
    description:
      "Compare daily, monthly, and annual token costs across OpenAI, Google Gemini, Anthropic Claude, and DeepSeek models.",
    badge: "Real-Time Multi-Model",
    highlight: "Save up to 80% on token selection",
    icon: Cpu,
    related: ["prompt-caching-calculator", "ai-agent-cost-estimator", "vllm-gpu-hardware-profiler"],
    footer: true,
  },
  {
    slug: "prompt-caching-calculator",
    category: "ai",
    title: "Prompt Caching Calculator",
    short: "Prompt Caching",
    tagline: "Cache hit rates, TTL & monthly savings",
    description:
      "Model cache hit rates, system prompt reuse, and calculate exact break-even ROI on provider prompt caching.",
    badge: "Cache ROI Engine",
    highlight: "Up to 90% input discount modeling",
    icon: TrendingDown,
    related: ["llm-api-cost-calculator", "ai-agent-cost-estimator", "gpt-4o-vs-claude-3-7-sonnet-cost"],
    simulatorSlug: "prompt-caching-prefix",
    footer: true,
  },
  {
    slug: "rag-embedding-cost-calculator",
    category: "ai",
    title: "RAG Embedding Cost Calculator",
    short: "RAG Embedding",
    tagline: "Vector dimension storage & RAM math",
    description:
      "Calculate token consumption, chunking overhead, and vector memory footprint (HNSW / Float32) for RAG pipelines.",
    badge: "Chunk & Memory Estimator",
    highlight: "Dimension & storage planner",
    icon: Layers,
    related: ["llm-api-cost-calculator", "prompt-caching-calculator", "json-payload-size-calculator"],
    footer: true,
  },
  {
    slug: "ai-agent-cost-estimator",
    category: "ai",
    title: "AI Agent Cost Estimator",
    short: "AI Agent Cost",
    tagline: "Multi-turn context window compounding",
    description:
      "Simulate multi-turn autonomous agent loops, context window compounding, and worst-case runaway costs.",
    badge: "Multi-Turn Loop Simulator",
    highlight: "Context compounding model",
    icon: Sparkles,
    related: ["prompt-caching-calculator", "llm-api-cost-calculator", "api-rate-limit-calculator"],
    footer: true,
  },

  // ── Cloud FinOps ──
  {
    slug: "aws-nat-gateway-cost-auditor",
    category: "cloud",
    title: "AWS NAT Gateway & Egress Auditor",
    short: "NAT Gateway Audit ★",
    tagline: "S3 endpoint traps, cross-AZ & fck-nat",
    description:
      "Audit S3 backup leaks, cross-AZ hairpinning, data processing fees, and fck-nat EC2 replacement savings with 1-click Terraform.",
    badge: "Flagship FinOps",
    highlight: "Uncover S3 traps & fck-nat ROI",
    icon: Network,
    related: ["cloud-egress-cost-calculator", "aws-lambda-pricing-calculator", "cloud-sql-storage-calculator"],
    simulatorSlug: "aws-nat-gateway-flow",
  },
  {
    slug: "k8s-karpenter-bin-packing-simulator",
    category: "cloud",
    title: "K8s Karpenter vs Cluster Autoscaler",
    short: "Karpenter Sizing ★",
    tagline: "Autoscaler node provisioning & spot savings",
    description:
      "Compare Karpenter and Cluster Autoscaler provisioning: DaemonSet tax, right-sizing savings, and multi-architecture spot optimization.",
    badge: "Flagship Simulator",
    highlight: "Karpenter vs CA cost delta",
    icon: Box,
    related: ["k8s-node-bin-packing", "cloud-egress-cost-calculator", "aws-nat-gateway-cost-auditor"],
    simulatorSlug: "k8s-autoscaling",
  },
  {
    slug: "aws-lambda-pricing-calculator",
    category: "cloud",
    title: "AWS Lambda Pricing Calculator",
    short: "Lambda Pricing",
    tagline: "x86 vs Arm, free tier & GB-second tiers",
    description:
      "Estimate your monthly AWS Lambda bill: requests, GB-seconds, x86 vs Arm (Graviton), volume tiers, ephemeral storage, and the always-free tier.",
    badge: "2026 Rate Card",
    highlight: "x86 vs Graviton savings",
    icon: Zap,
    related: ["cloud-run-vs-lambda-cost", "aws-nat-gateway-cost-auditor", "api-rate-limit-calculator"],
    simulatorSlug: "serverless-concurrency",
    footer: true,
  },
  {
    slug: "cloud-run-vs-lambda-cost",
    category: "cloud",
    title: "Cloud Run vs AWS Lambda",
    short: "Run vs Lambda",
    tagline: "Serverless concurrency & free tiers",
    description:
      "Side-by-side serverless compute cost comparison factoring in concurrency, vCPU seconds, and official free tiers.",
    badge: "Free-Tier Factored",
    highlight: "Concurrency impact analysis",
    icon: Server,
    related: ["aws-lambda-pricing-calculator", "cloud-egress-cost-calculator", "api-rate-limit-calculator"],
    simulatorSlug: "serverless-concurrency",
    footer: true,
  },
  {
    slug: "cloud-egress-cost-calculator",
    category: "cloud",
    title: "Cloud Egress Cost Calculator",
    short: "Egress Cost",
    tagline: "AWS vs GCP vs Azure per-GB egress",
    description:
      "Compare internet egress cost per GB across AWS, GCP, and Azure vs. CDNs and zero-egress Cloudflare R2 storage.",
    badge: "Per-GB Rate Card",
    highlight: "AWS vs GCP vs Azure vs R2",
    icon: Globe,
    related: ["aws-nat-gateway-cost-auditor", "cloud-sql-storage-calculator", "cloud-run-vs-lambda-cost"],
    simulatorSlug: "cdn-cloud-egress-flow",
    footer: true,
  },
  {
    slug: "cloud-sql-storage-calculator",
    category: "cloud",
    title: "Managed Postgres Storage Calculator",
    short: "SQL Storage",
    tagline: "12-month disk growth & HA backup costs",
    description:
      "Forecast 12-month disk growth, WAL backup retention footprints, and HA multi-zone replication storage bills.",
    badge: "12-Month Projection",
    highlight: "Backup retention math",
    icon: Database,
    related: ["cloud-egress-cost-calculator", "aws-nat-gateway-cost-auditor", "k8s-node-bin-packing"],
    footer: true,
  },
  {
    slug: "k8s-node-bin-packing",
    category: "cloud",
    title: "Kubernetes Bin Packing Calculator",
    short: "K8s Bin Packing",
    tagline: "Pods per node, waste % & node count",
    description:
      "Calculate how many pods fit per node, the node count you need, and wasted CPU/memory after DaemonSet and kube-reserved overhead.",
    badge: "Cluster Efficiency",
    highlight: "Eliminate idle node waste",
    icon: Cloud,
    related: ["k8s-karpenter-bin-packing-simulator", "cloud-sql-storage-calculator", "aws-nat-gateway-cost-auditor"],
    simulatorSlug: "k8s-autoscaling",
    footer: true,
  },

  // ── Developer Utilities ──
  {
    slug: "cron-expression-tester",
    category: "dev",
    title: "Cron Expression Tester",
    short: "Cron Tester",
    tagline: "5-field schedule evaluator & next runs",
    description:
      "Evaluate 5-field and 6-field cron expressions instantly with human-readable breakdowns and next 10 runs.",
    badge: "Zero-Latency Evaluator",
    highlight: "Timezone-aware scheduling",
    icon: Clock,
    related: ["api-rate-limit-calculator", "jwt-decoder-inspector", "json-payload-size-calculator"],
  },
  {
    slug: "jwt-decoder-inspector",
    category: "dev",
    title: "JWT Token Decoder & Inspector",
    short: "JWT Decoder",
    tagline: "100% in-browser safe claim parsing",
    description:
      "Parse JWT headers, claims, expiration countdown, and byte size 100% locally in the browser with zero leak risk.",
    badge: "100% Client-Side Safe",
    highlight: "No server transmission",
    icon: Lock,
    related: ["json-payload-size-calculator", "api-rate-limit-calculator", "cron-expression-tester"],
  },
  {
    slug: "json-payload-size-calculator",
    category: "dev",
    title: "JSON Payload Size Calculator",
    short: "JSON Size",
    tagline: "Raw, minified, Gzip & LLM token count",
    description:
      "Measure raw bytes, minified footprint, estimated Gzip compression, and approximate LLM token count for any JSON.",
    badge: "Compression & Tokens",
    highlight: "Payload budget optimization",
    icon: Terminal,
    related: ["jwt-decoder-inspector", "llm-api-cost-calculator", "api-rate-limit-calculator"],
  },
  {
    slug: "api-rate-limit-calculator",
    category: "dev",
    title: "API Rate Limit & Burst Calculator",
    short: "Rate Limits",
    tagline: "Token bucket capacity & Little's Law",
    description:
      "Calculate token bucket capacities, refill rates, and retry backoff headroom from target RPS and P95 latencies.",
    badge: "Token-Bucket Sizer",
    highlight: "Concurrency & burst planning",
    icon: Zap,
    related: ["aws-lambda-pricing-calculator", "cron-expression-tester", "json-payload-size-calculator"],
    simulatorSlug: "rate-limiter-retry-storm",
  },
];

export function toolHref(slug: string) {
  return `/tools/${slug}`;
}

export function getTool(slug: string): Tool | undefined {
  return tools.find((t) => t.slug === slug);
}

export function toolsByCategory(category: ToolCategory): Tool[] {
  return tools.filter((t) => t.category === category);
}
