import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SIMULATORS, simulatorHref } from "@/config/simulators";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Interactive Cloud & LLM FinOps Simulators — Simulate It, See the Bill",
  description:
    "Watch vLLM KV cache batching, AWS NAT Gateway packet flow, Kubernetes Karpenter autoscaling, Lambda vs Cloud Run concurrency, and API retry storms react live — with real-time dollar cost telemetry.",
  alternates: { canonical: `${siteConfig.url}/simulators` },
};

export default function SimulatorsIndexPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <header className="border-b border-slate-200 pb-8 max-w-3xl space-y-3">
          <p className="text-xs font-mono font-semibold uppercase tracking-widest text-blue-600">
            Interactive FinOps Lab · {SIMULATORS.length} Live Simulators
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Simulate the System, Then See the Bill
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Browser-native systems simulators that pair live infrastructure behavior (VRAM blocks, VPC packets, pod
            scheduling, cold starts, retry storms) directly with real-time cloud dollar economics.
          </p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {SIMULATORS.map((sim) => {
            const Icon = sim.icon;
            return (
              <Link
                key={sim.slug}
                href={simulatorHref(sim.slug)}
                className="group p-6 rounded-xl border border-slate-200 bg-white hover:border-slate-400 hover:shadow-sm transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 text-[11px] font-mono font-medium uppercase tracking-wider text-slate-500">
                      <Icon className="h-4 w-4 text-slate-600 group-hover:text-blue-600 transition-colors" />
                      <span>{sim.category}</span>
                    </div>
                    <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-slate-900 text-white">
                      LIVE SIM
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors mb-2">
                    {sim.title}
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed mb-5">{sim.description}</p>
                </div>

                <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-mono text-[11px] text-slate-500">{sim.billMetric}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-blue-600">
                    Launch <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </Link>
            );
          })}
        </section>
      </div>
    </div>
  );
}
