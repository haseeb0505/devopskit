import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Zap } from "lucide-react";
import NatGatewayPacketSimulator from "@/components/simulators/NatGatewayPacketSimulator";
import EmbedButton from "@/components/tools/EmbedButton";
import { siteConfig } from "@/config/site";

const url = `${siteConfig.url}/simulators/aws-nat-gateway-flow`;

export const metadata: Metadata = {
  title: "AWS NAT Gateway & VPC Egress Flow Simulator",
  description:
    "Interactive AWS VPC simulator: watch S3 backups, ECR pulls, and cross-AZ packets flow through NAT Gateway ($0.045/GB) vs S3 Gateway Endpoint ($0/GB) and fck-nat with a live monthly bill.",
  alternates: { canonical: url },
  openGraph: {
    title: "AWS NAT Gateway & VPC Egress Flow Simulator | DevOpsKit",
    description:
      "Visualize AWS NAT Gateway data processing leaks, S3 Gateway Endpoint savings, and cross-AZ hairpinning live in your browser.",
    url,
    type: "website",
    images: [{ url: `${siteConfig.url}/og-default.jpg`, width: 1200, height: 675, alt: "AWS NAT Gateway & VPC Egress Flow Simulator" }],
  },
};

const faqs = [
  {
    question: "Why does S3 traffic through an AWS NAT Gateway cost so much?",
    answer:
      "Without a free S3 Gateway VPC Endpoint in your private subnet route table, every gigabyte of S3 backup, log upload, or model download routes through your NAT Gateway and gets billed $0.045/GB in data processing fees ($900/month on 20 TB). Adding an S3 Gateway Endpoint routes S3 traffic directly over the AWS backbone for $0.00/GB.",
  },
  {
    question: "Is sharing 1 NAT Gateway across multiple AZs cheaper?",
    answer:
      "Only for very low traffic (<3 TB/month). Sharing 1 NAT Gateway across 3 AZs saves ~$65/month in hourly fees, but forces 2/3 of your traffic to cross Availability Zones at $0.02/GB round-trip — quickly costing more than running a NAT Gateway or fck-nat instance per AZ.",
  },
  {
    question: "How does fck-nat eliminate AWS NAT Gateway data processing fees?",
    answer:
      "fck-nat runs an open-source NAT AMI on a small EC2 instance (e.g. t4g.nano/micro at ~$3.50/month). EC2 instances do not charge AWS's $0.045/GB NAT Gateway processing fee, leaving you paying only standard internet egress ($0.09/GB) for external APIs.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "AWS NAT Gateway & VPC Egress Packet-Flow Simulator",
      description:
        "Interactive browser simulator visualizing AWS VPC NAT Gateway traffic, S3 Gateway Endpoints, cross-AZ hairpinning, and fck-nat savings with live monthly bill telemetry.",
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
        { "@type": "ListItem", position: 3, name: "AWS NAT Gateway Flow", item: url },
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

export default function AwsNatGatewayFlowSimulatorPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <nav className="flex items-center gap-2 text-xs text-slate-500 font-mono">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <Link href="/simulators" className="hover:text-blue-600">Simulators</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium">AWS NAT Gateway Flow</span>
        </nav>

        <header className="border-b border-slate-200 pb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                Interactive Simulator
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold inline-flex items-center gap-1">
                <Zap className="h-3 w-3" /> Live $/mo Egress Meter
              </span>
            </div>
            <EmbedButton slug="aws-nat-gateway-flow" />
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
            AWS NAT Gateway &amp; VPC Egress Packet-Flow Simulator
          </h1>
          <p className="text-base text-slate-600 max-w-3xl leading-relaxed">
            Watch S3 backups, ECR image pulls, and cross-AZ packets move through your AWS VPC in real time — and see
            exactly how much an S3 Gateway Endpoint ($0/GB) or fck-nat saves on your monthly bill.
          </p>
        </header>

        <NatGatewayPacketSimulator />

        <article className="pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm max-w-4xl">
          <section className="p-5 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-bold text-slate-900 text-base">Want 1-click Terraform &amp; a full FinOps audit?</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Generate ready-to-apply S3 Gateway Endpoint &amp; fck-nat Terraform snippets in our full auditor.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                href="/tools/aws-nat-gateway-cost-auditor"
                className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
              >
                Open NAT Gateway Auditor
              </Link>
              <Link
                href="/tools/cloud-egress-cost-calculator"
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 text-slate-800 text-xs font-semibold hover:bg-slate-100"
              >
                Cloud Egress Calculator
              </Link>
            </div>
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
