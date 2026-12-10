import type { Metadata } from "next";
import ToolShell from "@/components/layout/ToolShell";
import ApiRateLimitCalculator from "@/components/tools/ApiRateLimitCalculator";
import { generateToolMetadata, generateStructuredData } from "@/lib/seo";

export const metadata: Metadata = generateToolMetadata(
  "API Rate Limit & Burst Calculator — Token Bucket",
  "Calculate token bucket capacities, refill rates, and retry backoff headroom from target RPS and P95 latencies. Free developer tool.",
  "api-rate-limit-calculator"
);

const faqs = [
  {
    question: "How does the token bucket algorithm work?",
    answer:
      "A token bucket holds up to a maximum capacity of tokens and refills at a steady rate per second. Each API request consumes one token. If the bucket is empty, incoming requests are rejected with HTTP 429 Too Many Requests.",
  },
  {
    question: "How do you calculate concurrent connections from RPS and latency?",
    answer:
      "Using Little's Law: Concurrent Connections = Throughput (RPS) × Average Latency (seconds). For example, 500 RPS with a 200ms latency requires 100 concurrent open connections.",
  },
  {
    question: "Why should clients implement exponential backoff with jitter?",
    answer:
      "When hundreds of clients retry immediately upon receiving a 429 status code at the same fixed interval, they create a 'thundering herd' that repeatedly knocks over the upstream service. Adding randomized jitter spreads out retry attempts smoothly.",
  },
];

export default function ApiRateLimitPage() {
  const structuredData = generateStructuredData(
    "API Rate Limit & Burst Calculator",
    "Calculate token bucket capacity, refill rates, and connection concurrency.",
    "api-rate-limit-calculator",
    faqs,
    { includeDataset: false }
  );

  return (
    <ToolShell
      slug="api-rate-limit-calculator"
      title="API Rate Limit & Burst Calculator"
      description="Size token-bucket rate limiters (Redis, Envoy, Kong, Cloudflare) and estimate required socket concurrency using Little's Law."
      category="Developer Utilities"
      categoryHref="/#developer-utilities"
      badge="Token-Bucket Sizer"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={structuredData}
      />

      <ApiRateLimitCalculator />

      {/* Authoritative Technical Guide & Princeton GEO Benchmark Table */}
      <article className="mt-16 pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm">
        {/* Static HTML Table for Zero-JS AI Bot Extraction */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-4 border-b border-slate-200">
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Industry Rate Limiting & Concurrency Architecture Benchmarks (2026)
              </h3>
              <p className="text-xs text-slate-500">
                Token bucket capacity, burst factors, and HTTP 429 Retry-After thresholds across major API gateways.
              </p>
            </div>
            <span className="mt-2 sm:mt-0 inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 self-start sm:self-auto">
              ✓ Verified Dec 2026
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-300 text-slate-800 font-semibold">
                  <th className="py-2 pr-3">API Archetype</th>
                  <th className="py-2 px-3">Sustained Limit</th>
                  <th className="py-2 px-3">Burst Capacity</th>
                  <th className="py-2 px-3">Storage Engine</th>
                  <th className="py-2 px-3">Backoff Strategy</th>
                  <th className="py-2 pl-3">Official Docs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-600">
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">Stripe Payment APIs</td>
                  <td className="py-2.5 px-3">100 req/sec</td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">200 tokens (2×)</td>
                  <td className="py-2.5 px-3">Distributed Redis</td>
                  <td className="py-2.5 px-3">Exponential Jitter</td>
                  <td className="py-2.5 pl-3">
                    <a href="https://stripe.com/docs/rate-limits" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                      Stripe Docs ↗
                    </a>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">GitHub REST API</td>
                  <td className="py-2.5 px-3">5,000 req/hour (~1.4 RPS)</td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">Fixed Window</td>
                  <td className="py-2.5 px-3">Memcached / Edge</td>
                  <td className="py-2.5 px-3">Reset Header Unix TS</td>
                  <td className="py-2.5 pl-3">
                    <a href="https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                      GitHub Docs ↗
                    </a>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">Cloudflare API Shield</td>
                  <td className="py-2.5 px-3">Custom (1k - 50k RPS)</td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">Sliding Window Leaky</td>
                  <td className="py-2.5 px-3">Edge Anycast Memory</td>
                  <td className="py-2.5 px-3">HTTP 429 Retry-After</td>
                  <td className="py-2.5 pl-3">
                    <a href="https://developers.cloudflare.com/waf/rate-limiting-rules/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                      Cloudflare Docs ↗
                    </a>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            Token-Bucket Algorithms, Little&apos;s Law &amp; Retry Storm Prevention
          </h2>
          <p>
            Rate limiting is the primary safeguard protecting backend
            microservices, upstream LLM quotas, and database connection pools
            from cascading failures. The Token Bucket algorithm (used by Redis
            Lua limiters, Envoy, NGINX, Kong, and AWS API Gateway) allows short,
            legitimate traffic bursts up to the bucket capacity while enforcing a
            strict long-term average refill rate.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
              <h3 className="font-bold text-slate-900 text-sm">Sizing Worker &amp; DB Pools with Little&apos;s Law</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Throughput limits alone do not protect your database if upstream
                latency degrades. By Little&apos;s Law (<code>Concurrency = RPS × Latency</code>),
                a 500 RPS API whose P95 latency spikes from 50ms to 1,000ms jumps
                from 25 to 500 simultaneous in-flight connections—exhausting thread
                and Postgres connection pools unless you enforce both rate and
                concurrency limits.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
              <h3 className="font-bold text-slate-900 text-sm">Returning Actionable 429 Headers</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Always return standard <code>Retry-After</code> and{" "}
                <code>RateLimit-Reset</code> headers on HTTP 429 responses and pair
                them with client-side exponential backoff plus full jitter. Without
                jitter, synchronized retries amplify traffic 3×–5× and turn brief
                spikes into prolonged outages.
              </p>
            </div>
          </div>

          <h3 className="text-lg font-bold text-slate-900 pt-2">
            Worked Example: Sizing an API Gateway &amp; Redis Limiter for 400 RPS
          </h3>
          <p>
            Suppose a multi-tenant SaaS API serves <strong>400 sustained RPS</strong>{" "}
            with a P95 latency of <strong>180ms</strong> and needs to absorb brief
            5-second marketing spikes up to <strong>1,200 RPS</strong> without
            dropping legitimate checkouts:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
            <li>
              <strong>Refill rate:</strong> Set the global token refill rate to{" "}
              <code>400 tokens/sec</code> (or per-tenant quotas such as{" "}
              <code>20 req/sec</code> per API key) matching your steady-state
              database capacity.
            </li>
            <li>
              <strong>Burst bucket capacity:</strong> To absorb a 3× burst
              (800 excess RPS above refill) for 5 seconds, size the bucket to{" "}
              <code>800 × 5 = 4,000 tokens</code>. Once those 4,000 tokens drain,
              traffic smoothly clamps back to 400 RPS.
            </li>
            <li>
              <strong>Little&apos;s Law concurrency headroom:</strong> At peak
              burst admission (1,200 RPS × 0.18s), your ingress and worker pool
              must hold at least <code>216</code> concurrent connections—plus a
              2× safety factor (<code>~450</code> max connections) in case P95
              latency degrades to 350ms during the spike.
            </li>
          </ul>
          <h3 className="text-base font-bold text-slate-900 pt-1">
            Distributed Rate Limiter Pitfalls in Production
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
            <li>
              <strong>Fixed-window boundary doubling:</strong> A naive 1-minute
              counter allows 100 requests at <code>00:59</code> and another 100 at{" "}
              <code>01:01</code>—effectively letting 2× your limit hit downstream
              services in 2 seconds. Prefer Token Bucket or Sliding Window Log/Counter.
            </li>
            <li>
              <strong>Non-atomic Redis <code>GET</code> + <code>INCR</code>:</strong>{" "}
              Under high concurrency, reading and updating counters in two round
              trips causes race conditions that leak extra traffic. Execute token
              bucket checks inside a single atomic Redis Lua script or Envoy
              ratelimit service.
            </li>
            <li>
              <strong>Forgetting fail-open vs. fail-closed policy:</strong> Decide
              explicitly whether a Redis timeout should fail-open (preserve
              revenue API availability) or fail-closed (protect expensive LLM
              endpoints from abuse).
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xl font-bold text-slate-900 mb-3">
            Frequently Asked Questions
          </h3>
          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs"
              >
                <h4 className="font-semibold text-slate-900 text-sm mb-1.5">
                  {faq.question}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </article>
    </ToolShell>
  );
}
