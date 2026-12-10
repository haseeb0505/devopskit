import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { EMBED_REGISTRY } from "@/config/embeds";
import { siteConfig } from "@/config/site";
import KvCacheBatchingSimulator from "@/components/simulators/KvCacheBatchingSimulator";
import NatGatewayPacketSimulator from "@/components/simulators/NatGatewayPacketSimulator";
import K8sAutoscalingSimulator from "@/components/simulators/K8sAutoscalingSimulator";
import ServerlessConcurrencySimulator from "@/components/simulators/ServerlessConcurrencySimulator";
import RateLimiterRetryStormSimulator from "@/components/simulators/RateLimiterRetryStormSimulator";
import PromptCachingSimulator from "@/components/simulators/PromptCachingSimulator";
import CdnEgressFlowSimulator from "@/components/simulators/CdnEgressFlowSimulator";
import MultiAzLoadBalancerSimulator from "@/components/simulators/MultiAzLoadBalancerSimulator";
import VllmHardwareProfiler from "@/components/tools/VllmHardwareProfiler";
import AwsLambdaPricingCalculator from "@/components/tools/AwsLambdaPricingCalculator";
import NatGatewayAuditor from "@/components/tools/NatGatewayAuditor";
import KarpenterVsClusterAutoscaler from "@/components/tools/KarpenterVsClusterAutoscaler";
import K8sBinPackingCalculator from "@/components/tools/K8sBinPackingCalculator";
import CloudEgressCalculator from "@/components/tools/CloudEgressCalculator";
import PromptCachingCalculator from "@/components/tools/PromptCachingCalculator";
import LLMCostCalculator from "@/components/tools/LLMCostCalculator";
import CloudRunVsLambdaCalculator from "@/components/tools/CloudRunVsLambdaCalculator";

export function generateStaticParams() {
  return Object.keys(EMBED_REGISTRY).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const meta = EMBED_REGISTRY[slug];
  if (!meta) return {};
  return {
    title: `Embed: ${meta.title} | DevOpsKit`,
    robots: { index: false, follow: true },
  };
}

function renderWidget(slug: string) {
  switch (slug) {
    case "llm-kv-cache-batching":
      return (
        <Suspense fallback={<div className="h-[520px] rounded-2xl bg-slate-900 animate-pulse" />}>
          <KvCacheBatchingSimulator />
        </Suspense>
      );
    case "aws-nat-gateway-flow":
      return <NatGatewayPacketSimulator />;
    case "k8s-autoscaling":
      return <K8sAutoscalingSimulator />;
    case "serverless-concurrency":
      return <ServerlessConcurrencySimulator />;
    case "rate-limiter-retry-storm":
      return <RateLimiterRetryStormSimulator />;
    case "prompt-caching-prefix":
      return <PromptCachingSimulator />;
    case "cdn-cloud-egress-flow":
      return <CdnEgressFlowSimulator />;
    case "multi-az-load-balancing":
      return <MultiAzLoadBalancerSimulator />;
    case "vllm-gpu-hardware-profiler":
      return <VllmHardwareProfiler />;
    case "aws-lambda-pricing-calculator":
      return <AwsLambdaPricingCalculator />;
    case "aws-nat-gateway-cost-auditor":
      return <NatGatewayAuditor />;
    case "k8s-karpenter-bin-packing-simulator":
      return <KarpenterVsClusterAutoscaler />;
    case "k8s-node-bin-packing":
      return <K8sBinPackingCalculator />;
    case "cloud-egress-cost-calculator":
      return <CloudEgressCalculator />;
    case "prompt-caching-calculator":
      return <PromptCachingCalculator />;
    case "llm-api-cost-calculator":
      return <LLMCostCalculator />;
    case "cloud-run-vs-lambda-cost":
      return <CloudRunVsLambdaCalculator />;
    default:
      return null;
  }
}

export default async function EmbedWidgetPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const meta = EMBED_REGISTRY[slug];
  const widget = renderWidget(slug);
  if (!meta || !widget) notFound();

  const fullUrl = `${siteConfig.url}${meta.canonicalPath}`;

  return (
    <div className="p-4 bg-slate-50 min-h-screen">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <a
              href={siteConfig.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-slate-900 text-sm tracking-tight hover:text-blue-600"
            >
              DevOpsKit
            </a>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 font-semibold font-mono">
              {meta.badge}
            </span>
          </div>
          <a
            href={fullUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-blue-600 hover:underline font-medium"
          >
            Open Full Version ↗
          </a>
        </div>
        {widget}
      </div>
    </div>
  );
}
