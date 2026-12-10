import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass, Cpu, Play, BookOpen } from "lucide-react";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The page you requested could not be found on DevOpsKit. Explore our Cloud FinOps calculators, interactive simulators, and engineering guides.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="bg-slate-50 min-h-[70vh] flex items-center py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
        <div className="space-y-3">
          <p className="text-xs font-mono font-semibold uppercase tracking-widest text-blue-600">
            HTTP 404 · Route Not Found
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            We couldn&apos;t find that calculator or guide
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
            The URL may have moved or been mistyped. Jump directly into our interactive Cloud FinOps calculators,
            live infrastructure simulators, or open-weight GPU VRAM directory below.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
          <Link
            href="/#catalog"
            className="group p-5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 transition-colors space-y-1.5"
          >
            <div className="flex items-center gap-2 text-xs font-mono font-semibold text-blue-600">
              <Cpu className="h-4 w-4" /> 18 Calculators
            </div>
            <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600">
              Browse All FinOps &amp; AI Calculators
            </div>
            <p className="text-xs text-slate-500">
              LLM API pricing, vLLM GPU sizing, AWS NAT Gateway, Lambda, and Kubernetes bin-packing.
            </p>
          </Link>

          <Link
            href="/simulators"
            className="group p-5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 transition-colors space-y-1.5"
          >
            <div className="flex items-center gap-2 text-xs font-mono font-semibold text-indigo-600">
              <Play className="h-4 w-4" /> 8 Live Simulators
            </div>
            <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600">
              Interactive Infrastructure Simulators
            </div>
            <p className="text-xs text-slate-500">
              Watch KV cache batching, VPC packet flows, Karpenter autoscaling, and retry storms live.
            </p>
          </Link>

          <Link
            href="/vram"
            className="group p-5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 transition-colors space-y-1.5"
          >
            <div className="flex items-center gap-2 text-xs font-mono font-semibold text-emerald-600">
              <Compass className="h-4 w-4" /> GPU Sizing Directory
            </div>
            <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600">
              LLM VRAM Requirements (2026)
            </div>
            <p className="text-xs text-slate-500">
              Pre-computed FP16, FP8, AWQ INT4, and GGUF Q4 matrices for 12 open-weight models.
            </p>
          </Link>

          <Link
            href="/blog"
            className="group p-5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 transition-colors space-y-1.5"
          >
            <div className="flex items-center gap-2 text-xs font-mono font-semibold text-amber-600">
              <BookOpen className="h-4 w-4" /> Engineering Guides
            </div>
            <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600">
              FinOps Deep-Dive Blog
            </div>
            <p className="text-xs text-slate-500">
              Production formulas, Terraform fixes, and embedded simulators for cloud cost engineering.
            </p>
          </Link>
        </div>

        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-sm font-semibold transition-colors"
          >
            Return to Homepage <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
