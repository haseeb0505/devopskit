import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Globe } from "lucide-react";
import CdnEgressFlowSimulator from "@/components/simulators/CdnEgressFlowSimulator";
import EmbedButton from "@/components/tools/EmbedButton";
import { siteConfig } from "@/config/site";

const url = `${siteConfig.url}/simulators/cdn-cloud-egress-flow`;

export const metadata: Metadata = {
  title: "CDN & Cloud Egress Flow Simulator (S3 vs R2)",
  description:
    "Interactive 3D/2D CDN and cloud egress simulator. Trigger a global edge cache purge or viral 4× traffic spike to compare AWS S3/GCP/Azure origin egress bills against Edge CDNs and $0-egress Cloudflare R2.",
  alternates: { canonical: url },
};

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
