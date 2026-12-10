import { siteConfig } from "@/config/site";

export interface EmbedMeta {
  slug: string;
  title: string;
  badge: string;
  canonicalPath: string;
  defaultHeight: number;
}

export const EMBED_REGISTRY: Record<string, EmbedMeta> = {
  "llm-kv-cache-batching": {
    slug: "llm-kv-cache-batching",
    title: "LLM Continuous Batching & KV Cache Simulator",
    badge: "Live Simulator",
    canonicalPath: "/simulators/llm-kv-cache-batching",
    defaultHeight: 860,
  },
  "aws-nat-gateway-flow": {
    slug: "aws-nat-gateway-flow",
    title: "AWS NAT Gateway & VPC Egress Packet-Flow Simulator",
    badge: "Live Simulator",
    canonicalPath: "/simulators/aws-nat-gateway-flow",
    defaultHeight: 860,
  },
  "k8s-autoscaling": {
    slug: "k8s-autoscaling",
    title: "Kubernetes Autoscaling Simulator (Karpenter vs Cluster Autoscaler)",
    badge: "Live Simulator",
    canonicalPath: "/simulators/k8s-autoscaling",
    defaultHeight: 880,
  },
  "serverless-concurrency": {
    slug: "serverless-concurrency",
    title: "Serverless Concurrency Simulator (Lambda vs Cloud Run)",
    badge: "Live Simulator",
    canonicalPath: "/simulators/serverless-concurrency",
    defaultHeight: 860,
  },
  "rate-limiter-retry-storm": {
    slug: "rate-limiter-retry-storm",
    title: "API Rate Limiter & Retry Storm Simulator",
    badge: "Live Simulator",
    canonicalPath: "/simulators/rate-limiter-retry-storm",
    defaultHeight: 860,
  },
  "prompt-caching-prefix": {
    slug: "prompt-caching-prefix",
    title: "LLM Prompt Caching & Prefix Invalidation Simulator",
    badge: "Live Simulator",
    canonicalPath: "/simulators/prompt-caching-prefix",
    defaultHeight: 860,
  },
  "cdn-cloud-egress-flow": {
    slug: "cdn-cloud-egress-flow",
    title: "CDN & Cloud Egress Flow Simulator",
    badge: "Live Simulator",
    canonicalPath: "/simulators/cdn-cloud-egress-flow",
    defaultHeight: 860,
  },
  "multi-az-load-balancing": {
    slug: "multi-az-load-balancing",
    title: "Multi-AZ Load Balancing & Cross-AZ Tax Simulator",
    badge: "Live Simulator",
    canonicalPath: "/simulators/multi-az-load-balancing",
    defaultHeight: 860,
  },
  "vllm-gpu-hardware-profiler": {
    slug: "vllm-gpu-hardware-profiler",
    title: "vLLM GPU Hardware & VRAM Profiler",
    badge: "Live Calculator",
    canonicalPath: "/tools/vllm-gpu-hardware-profiler",
    defaultHeight: 780,
  },
  "aws-lambda-pricing-calculator": {
    slug: "aws-lambda-pricing-calculator",
    title: "AWS Lambda Pricing Calculator",
    badge: "Live Calculator",
    canonicalPath: "/tools/aws-lambda-pricing-calculator",
    defaultHeight: 740,
  },
  "aws-nat-gateway-cost-auditor": {
    slug: "aws-nat-gateway-cost-auditor",
    title: "AWS NAT Gateway Cost Auditor",
    badge: "Live Calculator",
    canonicalPath: "/tools/aws-nat-gateway-cost-auditor",
    defaultHeight: 780,
  },
  "k8s-karpenter-bin-packing-simulator": {
    slug: "k8s-karpenter-bin-packing-simulator",
    title: "Karpenter vs Cluster Autoscaler Simulator",
    badge: "Live Simulator",
    canonicalPath: "/tools/k8s-karpenter-bin-packing-simulator",
    defaultHeight: 780,
  },
  "k8s-node-bin-packing": {
    slug: "k8s-node-bin-packing",
    title: "Kubernetes Bin Packing Calculator",
    badge: "Live Calculator",
    canonicalPath: "/tools/k8s-node-bin-packing",
    defaultHeight: 720,
  },
  "cloud-egress-cost-calculator": {
    slug: "cloud-egress-cost-calculator",
    title: "Cloud Egress Cost Calculator",
    badge: "Live Calculator",
    canonicalPath: "/tools/cloud-egress-cost-calculator",
    defaultHeight: 700,
  },
  "prompt-caching-calculator": {
    slug: "prompt-caching-calculator",
    title: "Prompt Caching Cost Calculator",
    badge: "Live Calculator",
    canonicalPath: "/tools/prompt-caching-calculator",
    defaultHeight: 700,
  },
  "llm-api-cost-calculator": {
    slug: "llm-api-cost-calculator",
    title: "LLM API Cost Calculator",
    badge: "Live Calculator",
    canonicalPath: "/tools/llm-api-cost-calculator",
    defaultHeight: 760,
  },
  "cloud-run-vs-lambda-cost": {
    slug: "cloud-run-vs-lambda-cost",
    title: "Cloud Run vs AWS Lambda Calculator",
    badge: "Live Calculator",
    canonicalPath: "/tools/cloud-run-vs-lambda-cost",
    defaultHeight: 700,
  },
};

export function buildEmbedSnippet(slug: string): string | null {
  const meta = EMBED_REGISTRY[slug];
  if (!meta) return null;
  const embedUrl = `${siteConfig.url}/embed/${meta.slug}`;
  const fullUrl = `${siteConfig.url}${meta.canonicalPath}`;
  return `<iframe src="${embedUrl}" width="100%" height="${meta.defaultHeight}" style="border:1px solid #e2e8f0;border-radius:12px;" loading="lazy" title="${meta.title}"></iframe>\n<p style="font-size:12px;color:#64748b;margin-top:6px;">Interactive tool by <a href="${fullUrl}" target="_blank" rel="noopener">DevOpsKit</a></p>`;
}
