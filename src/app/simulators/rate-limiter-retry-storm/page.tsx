import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Zap } from "lucide-react";
import RateLimiterRetryStormSimulator from "@/components/simulators/RateLimiterRetryStormSimulator";
import EmbedButton from "@/components/tools/EmbedButton";
import { siteConfig } from "@/config/site";

const url = `${siteConfig.url}/simulators/rate-limiter-retry-storm`;

export const metadata: Metadata = {
  title: "API Rate Limiter & Retry Storm Simulator",
  description:
    "Interactive Token Bucket and Sliding Window rate limiter simulator. Trigger a retry storm to see load amplification, 429 cascades, exponential backoff + jitter recovery, and wasted API Gateway spend.",
  alternates: { canonical: url },
};

const faqs = [
  {
    question: "What is a retry storm and why does it cost money?",
    answer:
      "A retry storm happens when clients immediately retry 429 Too Many Requests or 503 errors without backoff. Each failed request spawns more requests, amplifying load 2–5× and starving healthy traffic. Because AWS API Gateway ($1–$3.50/1M), WAF, and authorizer Lambdas bill on rejected requests too, retry storms directly inflate cloud bills.",
  },
  {
    question: "Why does exponential backoff need jitter?",
    answer:
      "Without random jitter, thousands of clients that failed at the exact same second will all wake up and retry together at t+1s, t+2s, and t+4s (a thundering herd), keeping the rate limiter permanently saturated. Full jitter spreads retries evenly across the backoff window.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "API Rate Limiter & Retry Storm Simulator",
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
        { "@type": "ListItem", position: 3, name: "Rate Limiter & Retry Storm", item: url },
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

export default function RateLimiterRetryStormPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <nav className="flex items-center gap-2 text-xs text-slate-500 font-mono">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <Link href="/simulators" className="hover:text-blue-600">Simulators</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium">Rate Limiter &amp; Retry Storm</span>
        </nav>

        <header className="border-b border-slate-200 pb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                Interactive Simulator
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold inline-flex items-center gap-1">
                <Zap className="h-3 w-3" /> Wasted 429 Cost Meter
              </span>
            </div>
            <EmbedButton slug="rate-limiter-retry-storm" />
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
            API Rate Limiter &amp; Retry Storm Simulator
          </h1>
          <p className="text-base text-slate-600 max-w-3xl leading-relaxed">
            Visualize Token Bucket and Sliding Window rate limiting under traffic spikes — compare immediate client
            retry storms against exponential backoff with jitter, and measure wasted 429 API Gateway spend in real time.
          </p>
        </header>

        <RateLimiterRetryStormSimulator />

        <article className="pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm max-w-4xl">
          <section className="p-5 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-bold text-slate-900 text-base">Sizing your production token bucket?</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Compute exact bucket capacity, refill rates, and Little&apos;s Law concurrency headroom.
              </p>
            </div>
            <Link
              href="/tools/api-rate-limit-calculator"
              className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shrink-0"
            >
              Open Rate Limit Calculator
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
