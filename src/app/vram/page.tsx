import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Brain, Cpu, Zap } from "lucide-react";
import {
  POPULAR_MODELS,
  GPUS,
  weightsGiB,
  buildQuantizationTable,
} from "@/lib/calculators/vllmHardware";
import { generatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = generatePageMetadata(
  "LLM VRAM Requirements Directory (2026)",
  "Compare exact FP16, FP8, AWQ INT4, and GGUF Q4 VRAM requirements, tokens/sec, and cloud GPU costs across 12 open-weight LLMs and 8 GPUs.",
  "/vram"
);

export default function VramDirectoryPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <header className="border-b border-slate-200 pb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-mono font-medium mb-4">
            <Brain className="h-3.5 w-3.5" />
            <span>{POPULAR_MODELS.length} Open-Weight Models × {GPUS.length} GPUs</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            LLM VRAM Requirements &amp; GPU Sizing Guides (2026)
          </h1>
          <p className="text-base text-slate-600 max-w-3xl leading-relaxed">
            Exact GPU memory breakdowns for FP16, FP8, AWQ INT4, and GGUF Q4_K_M — including GQA/MLA KV cache growth,
            minimum GPU counts, estimated decode tokens/sec, and cloud rental costs.
          </p>
          <div className="mt-5">
            <Link
              href="/tools/vllm-gpu-hardware-profiler"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
            >
              <Zap className="h-3.5 w-3.5" />
              Open Interactive vLLM GPU Profiler
            </Link>
          </div>
        </header>

        {/* Models Grid */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Browse by Open-Weight Model</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {POPULAR_MODELS.map((model) => {
              const fp16 = weightsGiB(model.parametersB, "fp16");
              const fp8 = weightsGiB(model.parametersB, "fp8");
              const int4 = weightsGiB(model.parametersB, "awq-4bit");
              // Cheapest GPU that runs 4-bit
              const cheapest = GPUS.map((gpu) => ({
                gpu,
                q4: buildQuantizationTable(model, gpu).find((r) => r.precision === "awq-4bit")!,
              }))
                .filter((x) => x.q4.minGpus !== null)
                .sort((a, b) => a.q4.hourlyOnDemand - b.q4.hourlyOnDemand)[0];

              return (
                <Link
                  key={model.id}
                  href={`/vram/${model.id}`}
                  className="group p-5 rounded-2xl border border-slate-200 bg-white hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {model.architecture} • {model.parametersB}B
                        {model.architecture === "MoE" ? ` (${model.activeParametersB}B active)` : ""}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">{model.family}</span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors mb-1.5">
                      {model.name} VRAM
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed mb-4">{model.summary}</p>
                    <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                      <div>
                        <div className="text-[10px] text-slate-400">FP16</div>
                        <div className="font-semibold text-slate-800">{fp16.toFixed(0)} GB</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">FP8</div>
                        <div className="font-semibold text-slate-800">{fp8.toFixed(0)} GB</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">INT4</div>
                        <div className="font-semibold text-emerald-700">{int4.toFixed(0)} GB</div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-mono">
                      {cheapest
                        ? `From ${cheapest.q4.minGpus}× ${cheapest.gpu.shortName}`
                        : "Multi-node"}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-blue-600">
                      GPU matrix <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Reference GPU Table */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900">Supported GPUs &amp; Bandwidth Reference</h2>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-mono">
                  <th className="px-4 py-3 font-semibold">GPU</th>
                  <th className="px-4 py-3 font-semibold">VRAM</th>
                  <th className="px-4 py-3 font-semibold">Bandwidth</th>
                  <th className="px-4 py-3 font-semibold">Native FP8</th>
                  <th className="px-4 py-3 font-semibold">Cloud On-Demand</th>
                  <th className="px-4 py-3 font-semibold">Cloud Spot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {GPUS.map((g) => (
                  <tr key={g.id}>
                    <td className="px-4 py-2.5 font-sans font-semibold text-slate-900">{g.name}</td>
                    <td className="px-4 py-2.5">{g.vramGiB} GB {g.memoryType}</td>
                    <td className="px-4 py-2.5">{g.memoryBandwidthTBps.toFixed(2)} TB/s</td>
                    <td className="px-4 py-2.5">{g.supportsNativeFp8 ? "Yes" : "Emulated"}</td>
                    <td className="px-4 py-2.5">${g.hourlyRateOnDemand.toFixed(2)}/hr</td>
                    <td className="px-4 py-2.5 text-emerald-700">${g.hourlyRateSpot.toFixed(2)}/hr</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-600">
          <p>
            <strong className="text-slate-900">Hardware &amp; Inference References:</strong>{" "}
            <a
              href="https://docs.vllm.ai/en/latest/configuration/optimization.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              vLLM Optimization &amp; KV Cache Docs
            </a>{" "}
            &middot;{" "}
            <a
              href="https://www.nvidia.com/en-us/data-center/h200/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              NVIDIA H200 Data Center GPUs
            </a>{" "}
            &middot;{" "}
            <a
              href="https://www.amd.com/en/products/accelerators/instinct/mi300/mi300x.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              AMD Instinct MI300X Specs
            </a>
          </p>
        </section>
      </div>
    </div>
  );
}
