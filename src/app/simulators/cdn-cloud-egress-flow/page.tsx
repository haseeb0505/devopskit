import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Globe } from "lucide-react";
import CdnEgressFlowSimulator from "@/components/simulators/CdnEgressFlowSimulator";
import EmbedButton from "@/components/tools/EmbedButton";
import { siteConfig } from "@/config/site";
import { generatePageMetadata } from "@/lib/seo";

const url = `${siteConfig.url}/simulators/cdn-cloud-egress-flow`;

export const metadata: Metadata = generatePageMetadata(
  "CDN & Cloud Egress Flow Simulator (S3 vs R2)",
  "Interactive CDN and cloud egress simulator. Trigger cache purges or 4× spikes to compare AWS S3, GCP, Azure, and $0-egress Cloudflare R2 bills live.",
  "/simulators/cdn-cloud-egress-flow"
);

const faqs = [
  {
    question: "What happens to your cloud egress bill during a CDN cache purge?",
    answer:
      "Purging a global CDN cache causes an origin egress stampede: every regional edge PoP must re-fetch objects from your cloud origin (S3, GCS, or Azure Blob) simultaneously, triggering $0.08–$0.12/GB origin egress fees and spiking p50 latency until edge hit ratios recover. Enabling an Origin Shield collapses duplicate PoP fetches into a single regional tier.",
  },
  {
    question: "Why does Cloudflare R2 eliminate cloud egress fees?",
    answer:
      "Unlike AWS S3 ($0.09/GB), GCP Cloud Storage ($0.12/GB), and Azure Blob ($0.087/GB), Cloudflare R2 charges $0/GB for internet egress and CDN origin fill. For bandwidth-heavy workloads (media, downloads, AI datasets, SaaS assets), switching origin storage to R2 commonly cuts monthly bandwidth bills by 90–99%.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "CDN & Cloud Egress Flow Simulator",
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
        { "@type": "ListItem", position: 3, name: "CDN & Cloud Egress Flow", item: url },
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

export default function CdnEgressFlowPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <nav className="flex items-center gap-2 text-xs text-slate-500 font-mono">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <Link href="/simulators" className="hover:text-blue-600">Simulators</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium">CDN &amp; Cloud Egress Flow</span>
        </nav>

        <header className="border-b border-slate-200 pb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                Interactive Simulator
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold inline-flex items-center gap-1">
                <Globe className="h-3 w-3" /> Live $/mo Egress Meter
              </span>
            </div>
            <EmbedButton slug="cdn-cloud-egress-flow" />
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
            CDN &amp; Cloud Egress Flow Simulator
          </h1>
          <p className="text-base text-slate-600 max-w-3xl leading-relaxed">
            Visualize traffic flowing from AWS S3, GCP, Azure, or Cloudflare R2 through global edge PoPs — trigger
            cache purges and viral 4× spikes to see origin stampedes and monthly egress savings in real time.
          </p>
        </header>

        <CdnEgressFlowSimulator />

        <article className="pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm max-w-4xl">
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              How Origin Fill &amp; Cache Purges Multiply Cloud Bandwidth Bills
            </h2>
            <p>
              Most teams look at their CDN&apos;s edge hit ratio (for example, 95%) and assume their origin cloud bill
              is negligible. In reality, global CDNs operate hundreds of independent Points of Presence (PoPs). Every
              cold PoP—and every wildcard cache purge during a deployment—triggers simultaneous origin-fill fetches
              against AWS S3 ($0.09/GB), Google Cloud Storage ($0.12/GB), or Azure Blob ($0.087/GB).
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
                <h3 className="font-bold text-slate-900 text-sm">Origin Shield &amp; Tiered Caching</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Inserting a regional Origin Shield (or Cloudflare Tiered Cache) collapses duplicate misses from 200+
                  edge PoPs into a single upper-tier fetch, cutting origin egress volume by 60–85% during deployments
                  and viral traffic spikes without changing application code.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
                <h3 className="font-bold text-slate-900 text-sm">Zero-Egress Origin Storage (R2 / Backblaze B2)</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  For read-heavy assets—software binaries, video segments, model weights, or public media—moving origin
                  buckets to Cloudflare R2 ($0/GB egress) removes origin-fill billing entirely, turning unpredictable
                  egress spikes into flat, predictable storage costs.
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              Worked Example: 50 TB/mo Delivery Across Four Architectures
            </h2>
            <p>
              Consider a media or developer-tools platform serving <strong>50 TB/month</strong> of public assets
              (container artifacts, installers, or video chunks) with a 90% steady-state edge cache hit ratio and
              weekly CI deployments that purge stale paths:
            </p>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Origin + Delivery Architecture</th>
                    <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Origin Fill Rate</th>
                    <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Edge Egress Rate</th>
                    <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Est. Monthly Bandwidth</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Direct AWS S3 (No CDN)</td>
                    <td className="px-4 py-2.5 font-mono">50 TB @ ~$0.085/GB</td>
                    <td className="px-4 py-2.5 font-mono">—</td>
                    <td className="px-4 py-2.5 font-mono">~$4,350 / mo</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">AWS S3 + CloudFront</td>
                    <td className="px-4 py-2.5 font-mono">$0.00/GB (AWS internal)</td>
                    <td className="px-4 py-2.5 font-mono">50 TB @ ~$0.08/GB</td>
                    <td className="px-4 py-2.5 font-mono">~$4,050 / mo</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">AWS S3 + Third-Party CDN (90% CHR)</td>
                    <td className="px-4 py-2.5 font-mono">5 TB @ $0.09/GB ($460)</td>
                    <td className="px-4 py-2.5 font-mono">50 TB @ ~$0.01/GB</td>
                    <td className="px-4 py-2.5 font-mono">~$960 / mo</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Cloudflare R2 + Edge CDN</td>
                    <td className="px-4 py-2.5 font-mono">$0.00/GB</td>
                    <td className="px-4 py-2.5 font-mono">$0.00/GB (R2 public)</td>
                    <td className="px-4 py-2.5 font-mono">$0 egress (+storage)</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <h3 className="text-base font-bold text-slate-900 pt-1">
              Cache-Control &amp; Purge Best Practices
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
              <li>
                <strong>Use content-hashed filenames instead of wildcard purges:</strong> Serving{" "}
                <code>app.8f3a1c.js</code> with <code>Cache-Control: public, max-age=31536000, immutable</code>{" "}
                eliminates deployment purge storms completely.
              </li>
              <li>
                <strong>Enable stale-while-revalidate:</strong> Adding <code>stale-while-revalidate=60</code>{" "}
                lets edge PoPs serve cached bytes while refreshing asynchronously in the background, preventing
                thundering-herd origin fetches when TTLs expire.
              </li>
              <li>
                <strong>Strip noisy query strings at the edge:</strong> Marketing parameters like{" "}
                <code>utm_source</code> or <code>fbclid</code> fragment cache keys unless normalized in your CDN
                cache policy, silently dragging hit ratios down from 95% to 60%.
              </li>
            </ul>
          </section>

          <section className="p-5 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-bold text-slate-900 text-base">Comparing AWS vs GCP vs Azure egress tables?</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Calculate exact tiered per-GB internet egress across 1 TB to 100 TB/mo with CSV export.
              </p>
            </div>
            <Link
              href="/tools/cloud-egress-cost-calculator"
              className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shrink-0"
            >
              Open Cloud Egress Calculator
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
