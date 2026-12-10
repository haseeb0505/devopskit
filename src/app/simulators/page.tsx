import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Cpu, Activity, Network, Gauge, Box } from "lucide-react";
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

          <Link
            href="/tools/api-rate-limit-calculator"
            className="p-6 rounded-2xl border border-slate-200 bg-white/80 hover:border-slate-300 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
                  <Gauge className="h-5 w-5" />
                </div>
                <span className="text-[11px] font-mono font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  Planned • Calculator Live
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                Rate Limiter &amp; Retry Storm Simulator
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Token bucket, leaky bucket, and sliding window under traffic spikes — plus exponential backoff vs. retry
                storms and wasted compute spend.
              </p>
            </div>
            <span className="text-xs font-mono text-blue-600 font-semibold">Open Rate Limit Calculator →</span>
          </Link>
        </section>
      </div>
    </div>
  );
}
