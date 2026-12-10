import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Sparkles } from "lucide-react";
import PromptCachingSimulator from "@/components/simulators/PromptCachingSimulator";
import EmbedButton from "@/components/tools/EmbedButton";
import { siteConfig } from "@/config/site";

const url = `${siteConfig.url}/simulators/prompt-caching-prefix`;

export const metadata: Metadata = {
  title: "LLM Prompt Caching & Prefix Bust Simulator",
  description:
    "Interactive 3D/2D LLM prompt caching simulator. Compare Claude 3.7 Sonnet, GPT-4o, and Gemini 2.5 Pro prefix cache hit rates, TTL expiration, and how a timestamp at token 0 busts your cache.",
  alternates: { canonical: url },
};

const faqs = [
  {
    question: "Why does putting a timestamp at the top of a system prompt break prompt caching?",
    answer:
      "LLM prompt caching hashes the exact token prefix from position 0. If even a single dynamic token (like a timestamp, request ID, or user name) appears before your static system instructions or tool schemas, the prefix hash changes on every call — resulting in a 0% cache hit rate and paying Claude's +25% cache-write surcharge on every request.",
  },
  {
    question: "When does prompt caching lose money instead of saving money?",
    answer:
      "On providers with a cache-write surcharge (such as Claude's +25% write premium), if your traffic rate is slower than the 5-minute TTL window or you invalidate the prefix frequently, each write never gets enough reads to break even. Aim for at least 1 cache read per write within the TTL window.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "LLM Prompt Caching & Prefix Invalidation Simulator",
      url,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "All",
      isAccessibleForFree: true,
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
        { "@type": "ListItem", position: 2, name: "Simulators", item: `${siteConfig.url}/simulators` },
        { "@type": "ListItem", position: 3, name: "Prompt Caching & Prefix Invalidation", item: url },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    },
  ],
};

export default function PromptCachingSimulatorPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <nav className="flex items-center gap-2 text-xs text-slate-500 font-mono">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <Link href="/simulators" className="hover:text-blue-600">Simulators</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium">Prompt Caching &amp; Prefix Invalidation</span>
        </nav>

        <header className="border-b border-slate-200 pb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                Interactive Simulator
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold inline-flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> Live $/1M Input &amp; TTFT
              </span>
            </div>
            <EmbedButton slug="prompt-caching-prefix" />
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
            LLM Prompt Caching &amp; Prefix Invalidation Simulator
          </h1>
          <p className="text-base text-slate-600 max-w-3xl leading-relaxed">
            Watch KV prefix caches warm up, expire on TTL, and instantly bust when a dynamic timestamp slips to the
            top of your prompt — with live monthly cost and TTFT telemetry across Claude 3.7, GPT-4o, and Gemini 2.5 Pro.
          </p>
        </header>

        <PromptCachingSimulator />

        <article className="pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm max-w-4xl">
          <section className="p-5 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-bold text-slate-900 text-base">Need exact multi-model break-even math?</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Compare 7 LLM providers side-by-side with exact write surcharges, TTLs, and CSV export.
              </p>
            </div>
            <Link
              href="/tools/prompt-caching-calculator"
              className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shrink-0"
            >
              Open Prompt Caching Calculator
            </Link>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {faqs.map((f) => (
                <div key={f.question} className="p-4 rounded-xl bg-white border border-slate-200">
                  <h3 className="font-semibold text-slate-900 text-sm mb-1.5">{f.question}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{f.answer}</p>
                </div>
              ))}
            </div>
          </section>
        </article>
      </div>
    </div>
  );
}
