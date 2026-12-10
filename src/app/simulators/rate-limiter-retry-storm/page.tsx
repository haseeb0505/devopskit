import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Zap } from "lucide-react";
import RateLimiterRetryStormSimulator from "@/components/simulators/RateLimiterRetryStormSimulator";
import EmbedButton from "@/components/tools/EmbedButton";
import { siteConfig } from "@/config/site";
import { generatePageMetadata } from "@/lib/seo";

const url = `${siteConfig.url}/simulators/rate-limiter-retry-storm`;

export const metadata: Metadata = generatePageMetadata(
  "API Rate Limiter & Retry Storm Simulator",
  "Simulate Token Bucket and Sliding Window rate limiting, 429 retry storms, exponential backoff with jitter, and wasted API Gateway spend live.",
  "/simulators/rate-limiter-retry-storm"
);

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
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              How Retry Storms Turn Brief Spikes into Cloud Billing Outages
            </h2>
            <p>
              When a rate limiter rejects excess requests with HTTP 429, poorly configured SDKs and mobile clients
              immediately retry in a tight loop. Instead of letting traffic subside, each rejected call generates 2–5
              additional requests—creating positive feedback that locks the bucket at 0 tokens long after the original
              spike has ended. Because AWS API Gateway ($1.00–$3.50/1M calls), CloudFront, and Lambda authorizers meter
              rejected calls too, retry storms directly inflate monthly infrastructure spend.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
                <h3 className="font-bold text-slate-900 text-sm">Full Jitter &amp; Retry Budgets</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Replace fixed retry intervals with capped exponential backoff plus full jitter (
                  <code>sleep = random(0, min(cap, base × 2^attempt))</code>) and enforce a client-side retry budget
                  (for example, max 10% of total requests may be retries) so degraded dependencies can recover cleanly.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
                <h3 className="font-bold text-slate-900 text-sm">Token Bucket vs. Sliding Window</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Token Bucket smooths average throughput while permitting controlled bursts up to bucket capacity,
                  making it ideal for user-facing APIs. Sliding Window enforces strict per-window ceilings without
                  fixed-window boundary bursts, which is preferred for strict upstream quota enforcement.
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              Retry Strategy Comparison &amp; 429 Cost Amplification Math
            </h2>
            <p>
              When an upstream API enforces a 500 RPS limit and a 3× traffic burst hits (1,500 RPS), the client
              retry policy determines whether the incident self-heals in seconds or snowballs into a sustained
              outage:
            </p>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Client Retry Strategy</th>
                    <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Load Amplification</th>
                    <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Recovery Behavior</th>
                    <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Wasted 429 Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Immediate Retry (3×, 0ms delay)</td>
                    <td className="px-4 py-2.5 font-mono">3.0× – 4.0×</td>
                    <td className="px-4 py-2.5">Metastable lock-up</td>
                    <td className="px-4 py-2.5 font-mono">Severe (75%+ rejected)</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Exponential Backoff (No Jitter)</td>
                    <td className="px-4 py-2.5 font-mono">1.8× – 2.5×</td>
                    <td className="px-4 py-2.5">Periodic thundering herds</td>
                    <td className="px-4 py-2.5 font-mono">Moderate (sawtooth spikes)</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Full Jitter + Retry-After + Budget</td>
                    <td className="px-4 py-2.5 font-mono">&le; 1.1×</td>
                    <td className="px-4 py-2.5">Smooth drain in 1–2 windows</td>
                    <td className="px-4 py-2.5 font-mono">Minimal (&lt;5% wasted)</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              <strong>Worked Cost Example:</strong> A B2B webhook platform fronted by AWS REST API Gateway
              ($3.50/1M calls) + WAF ($0.60/1M) experiences a 20-minute retry storm where 2,000 workers hammer a
              throttled endpoint at 8,000 RPS (9.6 million rejected calls). That single 20-minute loop burns{" "}
              <code>$39.36</code> in gateway/WAF fees plus downstream Lambda authorizer and CloudWatch log ingestion
              charges. Over a month of recurring peak-hour storms, unthrottled retries routinely add hundreds of
              dollars in pure 429 overhead.
            </p>
            <h3 className="text-base font-bold text-slate-900 pt-1">
              Production Defense-in-Depth Checklist
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
              <li>
                <strong>Emit explicit <code>Retry-After</code> headers:</strong> Tell well-behaved SDKs the exact
                number of seconds until tokens refill rather than forcing them to guess.
              </li>
              <li>
                <strong>Avoid stacked retries across microservices:</strong> If Service A retries 3× and Service B
                retries 3×, a single downstream timeout multiplies into <code>3 × 3 = 9</code> (or 27 across three
                hops) requests. Retry only at the outermost edge or enforce a shared request deadline.
              </li>
              <li>
                <strong>Use HTTP API Gateway ($1.00/1M) or Cloudflare Workers for edge shedding:</strong> Rejecting
                abusive bursts at the CDN edge costs a fraction of letting 429s hit origin Lambdas or NAT Gateways.
              </li>
            </ul>
          </section>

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
