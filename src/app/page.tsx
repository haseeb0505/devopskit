import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Brain, Play } from "lucide-react";
import { siteConfig } from "@/config/site";
import { tools } from "@/config/tools";
import { SIMULATORS } from "@/config/simulators";
import { POPULAR_MODELS } from "@/lib/calculators/vllmHardware";
import HomeCatalog from "@/components/home/HomeCatalog";

export const metadata: Metadata = {
  alternates: { canonical: siteConfig.url },
};

const HOME_FAQS = [
  {
    question: "How are the simulators different from the cost calculators?",
    answer:
      "Simulators animate live queueing, batching, packet flows, and scaling events step by step. Calculators model monthly bills, break-even points, and multi-provider cost tables.",
  },
  {
    question: "Does DevOpsKit upload my VPC topology, JWTs, or JSON payloads?",
    answer:
      "No. The site is a static export with no backend server or database. Your calculator inputs, JWTs, JSON payloads, and topologies never leave your browser — you can even go offline after loading a page and every tool keeps working.",
  },
  {
    question: "How often are LLM and cloud pricing tables updated?",
    answer:
      "Pricing is tracked against public 2026 rate cards and validated before each build so model costs, prompt caching discounts, and egress tiers stay current.",
  },
  {
    question: "Can I share a cost estimate or embed a simulator with my team?",
    answer:
      "Yes. Calculators sync inputs directly to the URL so teammates open the exact same scenario, and every cost tool supports one-click Markdown and CSV exports for Slack or architecture reviews.",
  },
];

export default function HomePage() {
  const featuredModels = POPULAR_MODELS.filter((m) =>
    ["qwen3-32b", "qwen3-30b-a3b", "llama-3.3-70b", "llama-4-scout", "deepseek-r1-671b", "gemma-3-27b"].includes(m.id)
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteConfig.url}/#organization`,
        name: siteConfig.shortName,
        url: siteConfig.url,
        logo: `${siteConfig.url}/icon.svg`,
        email: siteConfig.contactEmail,
      },
      {
        "@type": "WebSite",
        "@id": `${siteConfig.url}/#website`,
        name: siteConfig.name,
        url: siteConfig.url,
        description: siteConfig.description,
        publisher: { "@id": `${siteConfig.url}/#organization` },
      },
      {
        "@type": "CollectionPage",
        "@id": `${siteConfig.url}/#webpage`,
        url: siteConfig.url,
        name: siteConfig.name,
        description: siteConfig.description,
        isPartOf: { "@id": `${siteConfig.url}/#website` },
        datePublished: "2026-11-16",
        dateModified: "2026-12-10",
      },
      {
        "@type": "FAQPage",
        "@id": `${siteConfig.url}/#faq`,
        mainEntity: HOME_FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="bg-slate-50 min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Clean Editorial Hero */}
      <section className="bg-white border-b border-slate-200 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-mono font-semibold uppercase tracking-widest text-blue-600 mb-3">
              Cloud FinOps &amp; AI Infrastructure Workbench
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.12]">
              Simulate the system. See the cloud bill before you deploy.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              Interactive simulators, verified 2026 cost calculators, and model-by-model GPU VRAM guides — 100%
              client-side, no logins, no backend.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/simulators"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-sm font-semibold transition-colors"
              >
                <Play className="h-3.5 w-3.5" />
                Explore {SIMULATORS.length} Live Simulators
              </Link>
              <Link
                href="#catalog"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-sm font-semibold transition-colors"
              >
                Browse {tools.length} Calculators
              </Link>
              <Link
                href="/vram"
                className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                12×8 VRAM Guides <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap gap-x-8 gap-y-2 text-xs font-mono text-slate-500">
              <span><strong className="text-slate-900">{SIMULATORS.length}</strong> Interactive Simulators</span>
              <span><strong className="text-slate-900">{tools.length}</strong> FinOps Calculators</span>
              <span><strong className="text-slate-900">12×8</strong> GPU VRAM Matrices</span>
              <span><strong className="text-slate-900">100%</strong> Client-Side</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        {/* Unified Search + Filter Catalog (Simulators + All 18 Calculators) */}
        <HomeCatalog />

        {/* Clean VRAM Directory Spotlight */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-slate-500 mb-1">
                <Brain className="h-3.5 w-3.5 text-blue-600" />
                <span>Open-Weight GPU Sizing</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                LLM VRAM Requirements Directory (2026)
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Pre-computed FP16, FP8, AWQ INT4, and GGUF Q4 tables across RTX 4090/5090, L40S, A100, H100, H200, B200,
                and MI300X.
              </p>
            </div>
            <Link
              href="/vram"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline shrink-0"
            >
              All 12 models × 8 GPUs <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {featuredModels.map((m) => (
              <Link
                key={m.id}
                href={`/vram/${m.id}`}
                className="group p-3.5 rounded-xl border border-slate-200 hover:border-slate-400 bg-slate-50/50 hover:bg-white transition-all"
              >
                <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 truncate">
                  {m.shortName}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-1">
                  {m.parametersB}B · {m.architecture}
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Editorial Overview & Common Questions */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div className="max-w-3xl">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                How DevOpsKit Works &amp; Common Questions
              </h2>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Built for platform, cloud, and AI engineers who want fast cost numbers and real system behavior without logins or SaaS lock-in. Compare GPU VRAM sizing, NAT gateway egress, serverless concurrency, Kubernetes bin-packing, and LLM token budgets side by side before deploying.
              </p>
            </div>
            <p className="text-xs font-mono text-slate-500 shrink-0">
              Rate cards verified <time dateTime="2026-12-10">December 10, 2026</time>
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900">100% Client-Side Computation</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Every calculation, JWT decode, JSON check, and simulation runs locally inside your browser. No payloads, tokens, or architecture inputs are ever transmitted to our servers.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900">Verified 2026 Public Rate Cards</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Cloud and AI pricing tables use current public provider pricing across AWS, GCP, Azure, OpenAI, Anthropic, Google Gemini, DeepSeek, and open-weight GPU rentals.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900">Shareable State &amp; Exports</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Copy a bookmarkable URL with all slider values in the query string, export CSV tables, grab Markdown summaries for pull requests, or copy Terraform fixes.
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6">
            {HOME_FAQS.map((faq) => (
              <div key={faq.question} className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900">{faq.question}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>

          <div className="pt-6 border-t border-slate-100 space-y-2.5 text-xs text-slate-600 leading-relaxed">
            <p>
              <strong className="text-slate-900">Authoritative Rate-Card Sources:</strong> Calculations reference public provider documentation from{" "}
              <a
                href="https://aws.amazon.com/pricing/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                AWS Pricing
              </a>
              ,{" "}
              <a
                href="https://cloud.google.com/pricing"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                Google Cloud Pricing
              </a>
              ,{" "}
              <a
                href="https://openai.com/api/pricing/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                OpenAI API Pricing
              </a>
              , and{" "}
              <a
                href="https://www.anthropic.com/pricing"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                Anthropic Pricing
              </a>
              .
            </p>
            <p>
              <strong className="text-slate-900">Maintainer Expertise &amp; Editorial Methodology:</strong> Maintained by practicing cloud infrastructure and AI platform engineers. Read our{" "}
              <Link href="/about" className="text-blue-600 hover:underline">
                Methodology &amp; Editorial Policy
              </Link>{" "}
              and{" "}
              <Link href="/reports/2026-llm-cloud-pricing-index" className="text-blue-600 hover:underline">
                2026 Pricing Index
              </Link>
              .
            </p>
            <p className="text-slate-500">
              <strong className="text-slate-700">Disclaimer:</strong> All calculations and simulations are estimates for architectural planning based on public provider rate cards and do not constitute billing guarantees or financial advice. See{" "}
              <Link href="/terms" className="text-blue-600 hover:underline">
                Full Terms &amp; Disclaimer
              </Link>
              .
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
