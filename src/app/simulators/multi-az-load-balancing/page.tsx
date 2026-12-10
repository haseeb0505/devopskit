import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Share2 } from "lucide-react";
import MultiAzLoadBalancerSimulator from "@/components/simulators/MultiAzLoadBalancerSimulator";
import EmbedButton from "@/components/tools/EmbedButton";
import { siteConfig } from "@/config/site";

const url = `${siteConfig.url}/simulators/multi-az-load-balancing`;

export const metadata: Metadata = {
  title: "Multi-AZ Load Balancer & Cross-AZ Tax Simulator",
  description:
    "Interactive 3D/2D Multi-AZ load balancer simulator. Compare Round Robin, Least Connections, and AZ-Aware routing, crash a server to watch health check failover, and see how AWS $0.02/GB cross-AZ data transfer adds up.",
  alternates: { canonical: url },
};

const faqs = [
  {
    question: "Why does Round Robin load balancing create a hidden AWS Cross-AZ bill?",
    answer:
      "In a standard 3-AZ AWS deployment with cross-zone load balancing enabled, ~66.7% of requests received by an ALB/NLB or service mesh node in one Availability Zone are routed to a backend instance in a different AZ. AWS charges $0.01/GB out plus $0.01/GB in ($0.02/GB round-trip) for inter-AZ traffic, which quickly reaches thousands of dollars per month at high RPS.",
  },
  {
    question: "How does AZ-Aware (Topology-Aware) routing work during a failure?",
    answer:
      "AZ-Aware routing keeps requests inside the same Availability Zone whenever healthy local capacity exists — reducing cross-AZ transfer to $0/mo and shaving ~1–2ms off latency. If all servers in an AZ crash or fail health checks, traffic automatically spills over to surviving AZs until recovery.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Multi-AZ Load Balancing & Cross-AZ Tax Simulator",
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
        { "@type": "ListItem", position: 3, name: "Multi-AZ Load Balancing", item: url },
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

export default function MultiAzLoadBalancingPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <nav className="flex items-center gap-2 text-xs text-slate-500 font-mono">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <Link href="/simulators" className="hover:text-blue-600">Simulators</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium">Multi-AZ Load Balancing</span>
        </nav>

        <header className="border-b border-slate-200 pb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                Interactive Simulator
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold inline-flex items-center gap-1">
                <Share2 className="h-3 w-3" /> Live $0.02/GB Cross-AZ Tax
              </span>
            </div>
            <EmbedButton slug="multi-az-load-balancing" />
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
            Multi-AZ Load Balancing &amp; Cross-AZ Tax Simulator
          </h1>
          <p className="text-base text-slate-600 max-w-3xl leading-relaxed">
            Orbit a live 3-AZ backend pool behind a load balancer. Compare Round Robin, Least Connections, and
            AZ-Aware routing — crash a server, trigger 3× spikes, and watch the hidden AWS $0.02/GB cross-AZ tax
            disappear.
          </p>
        </header>

        <MultiAzLoadBalancerSimulator />

        <article className="pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm max-w-4xl">
          <section className="p-5 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-bold text-slate-900 text-base">Auditing AWS VPC &amp; cross-AZ networking costs?</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Calculate NAT Gateway data processing, cross-AZ hairpinning, and generate 1-click Terraform fixes.
              </p>
            </div>
            <Link
              href="/tools/aws-nat-gateway-cost-auditor"
              className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shrink-0"
            >
              Open AWS NAT Auditor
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
