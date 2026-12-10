import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Cpu, Activity, Network, Gauge, Box, Server } from "lucide-react";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Interactive Cloud & LLM FinOps Simulators — Simulate It, See the Bill",
  description:
    "Watch distributed systems, vLLM KV cache continuous batching, cloud networking, and autoscalers react in real time — alongside live dollar cost telemetry.",
  alternates: { canonical: `${siteConfig.url}/simulators` },
};

export default function SimulatorsIndexPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-10 sm:py-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <header className="border-b border-slate-200 pb-8 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-mono font-medium">
            <Activity className="h-3.5 w-3.5" />
            <span>Interactive FinOps Simulators</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Simulate the System, Then See the Bill
          </h1>
          <p className="text-base text-slate-600 max-w-3xl leading-relaxed">
            Interactive, browser-native simulations that pair live systems behavior (VRAM block allocation, queuing,
            evictions) directly with real-time dollar unit economics.
          </p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Live Simulator #1 */}
          <Link
            href="/simulators/llm-kv-cache-batching"
            className="group p-6 rounded-2xl border-2 border-blue-200 bg-white hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                  <Cpu className="h-5 w-5" />
                </div>
                <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  LIVE NOW
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors mb-2">
                LLM Inference Batching &amp; KV Cache Simulator
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Watch vLLM continuous batching vs. static batching fill a 96-block PagedAttention GPU VRAM grid,
                trigger KV cache preemptions under traffic spikes, and see live <strong>$/1M output tokens</strong>.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-mono">
              <span className="text-blue-600 font-medium">PagedAttention • Continuous vs Static</span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold group-hover:bg-blue-700 transition-colors">
                Launch Simulator <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>

          {/* Live Simulator #2 */}
          <Link
            href="/simulators/aws-nat-gateway-flow"
            className="group p-6 rounded-2xl border-2 border-indigo-200 bg-white hover:border-indigo-400 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
                  <Network className="h-5 w-5" />
                </div>
                <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  LIVE NOW
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 group-hover:text-indigo-600 transition-colors mb-2">
                AWS NAT Gateway &amp; VPC Egress Simulator
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Animated VPC packet flow comparing Private Subnet → NAT Gateway → S3 ($0.045/GB) vs. S3 Gateway Endpoint
                ($0/GB), cross-AZ hairpinning, and fck-nat with a live <strong>$/month</strong> bill meter.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-mono">
              <span className="text-indigo-600 font-medium">S3 Endpoint • fck-nat • Cross-AZ</span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold group-hover:bg-indigo-700 transition-colors">
                Launch Simulator <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>

          {/* Live Simulator #3 */}
          <Link
            href="/simulators/k8s-autoscaling"
            className="group p-6 rounded-2xl border-2 border-emerald-200 bg-white hover:border-emerald-400 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                  <Box className="h-5 w-5" />
                </div>
                <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  LIVE NOW
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 group-hover:text-emerald-700 transition-colors mb-2">
                K8s Autoscaling: Karpenter vs Cluster Autoscaler
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Race Karpenter against Cluster Autoscaler side-by-side under pod spikes and traffic drops — comparing
                boot times, Spot right-sizing, idle cooldown waste, and live <strong>$/month</strong> EC2 spend.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-mono">
              <span className="text-emerald-700 font-medium">Spot • Graviton • Consolidation</span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold group-hover:bg-emerald-700 transition-colors">
                Launch Simulator <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>

          {/* Live Simulator #4 */}
          <Link
            href="/simulators/serverless-concurrency"
            className="group p-6 rounded-2xl border-2 border-amber-200 bg-white hover:border-amber-400 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                  <Server className="h-5 w-5" />
                </div>
                <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  LIVE NOW
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 group-hover:text-amber-700 transition-colors mb-2">
                Serverless Concurrency: Lambda vs Cloud Run
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Watch AWS Lambda 1:1 execution environments and cold starts race Google Cloud Run multi-request
                containers under traffic bursts with live <strong>$/month</strong> telemetry.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-mono">
              <span className="text-amber-700 font-medium">Cold Starts • 1:1 vs Multi-Conc</span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold group-hover:bg-amber-700 transition-colors">
                Launch Simulator <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>

          {/* Live Simulator #5 (Rate Limiter & Retry Storm) */}
          <Link
            href="/simulators/rate-limiter-retry-storm"
            className="group p-6 rounded-2xl border-2 border-rose-200 bg-white hover:border-rose-400 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                  <Gauge className="h-5 w-5" />
                </div>
                <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  LIVE NOW
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 group-hover:text-rose-700 transition-colors mb-2">
                API Rate Limiter &amp; Retry Storm Simulator
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Token bucket &amp; sliding window under traffic spikes — trigger an immediate retry storm vs.
                exponential backoff + jitter and measure wasted 429 API Gateway <strong>$/month</strong>.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-mono">
              <span className="text-rose-700 font-medium">Token Bucket • Retry Storm • Jitter</span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold group-hover:bg-rose-700 transition-colors">
                Launch Simulator <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        </section>
      </div>
    </div>
  );
}
