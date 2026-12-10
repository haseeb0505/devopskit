import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Zap } from "lucide-react";
import K8sAutoscalingSimulator from "@/components/simulators/K8sAutoscalingSimulator";
import EmbedButton from "@/components/tools/EmbedButton";
import { siteConfig } from "@/config/site";

const url = `${siteConfig.url}/simulators/k8s-autoscaling`;

export const metadata: Metadata = {
  title: "K8s Autoscaling Simulator: Karpenter vs CA",
  description:
    "Watch Karpenter race Kubernetes Cluster Autoscaler under live pod spikes and scale-downs. Compare EC2 provisioning latency, idle cooldown waste, Spot right-sizing, and monthly EKS cost.",
  alternates: { canonical: url },
  openGraph: {
    title: "K8s Autoscaling Simulator: Karpenter vs CA | DevOpsKit",
    description:
      "Interactive EKS autoscaling simulation comparing Karpenter right-sizing & consolidation against Cluster Autoscaler node groups with live $/month telemetry.",
    url,
    type: "website",
    images: [{ url: `${siteConfig.url}/og-default.jpg`, width: 1200, height: 675, alt: "Kubernetes Autoscaling Simulator" }],
  },
};

const faqs = [
  {
    question: "Why does Karpenter scale faster than Kubernetes Cluster Autoscaler?",
    answer:
      "Cluster Autoscaler modifies an AWS Auto Scaling Group (ASG) desired count and waits for the ASG controller to launch an instance, typically taking 2–4 minutes. Karpenter calls the EC2 Fleet API directly with the exact instance types needed for pending pods, usually scheduling pods in 30–50 seconds.",
  },
  {
    question: "How does Karpenter consolidation save money during traffic drops?",
    answer:
      "Cluster Autoscaler waits for a 10-minute scale-down delay and can only remove nodes under 50% utilization without replacing them with smaller instance types. Karpenter actively bin-packs pods onto fewer or smaller nodes within seconds of traffic dropping, eliminating idle node waste.",
  },
  {
    question: "Does Karpenter still save money without Spot instances?",
    answer:
      "Yes. Even on 100% On-Demand instances, Karpenter typically cuts EKS compute spend by 20–35% by mixing Graviton (c7g/m7g/r7g) families to match pod CPU-to-RAM ratios and consolidating underutilized nodes.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Kubernetes Autoscaling Simulator (Karpenter vs Cluster Autoscaler)",
      description:
        "Side-by-side interactive simulation of AWS EKS Karpenter vs Kubernetes Cluster Autoscaler under pod spikes and traffic drops with live monthly cost comparison.",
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
        { "@type": "ListItem", position: 3, name: "K8s Autoscaling", item: url },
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

export default function K8sAutoscalingSimulatorPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <nav className="flex items-center gap-2 text-xs text-slate-500 font-mono">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <Link href="/simulators" className="hover:text-blue-600">Simulators</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium">K8s Autoscaling</span>
        </nav>

        <header className="border-b border-slate-200 pb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                Interactive Simulator
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold inline-flex items-center gap-1">
                <Zap className="h-3 w-3" /> Side-by-Side Live Cost
              </span>
            </div>
            <EmbedButton slug="k8s-autoscaling" />
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
            Kubernetes Autoscaling Simulator: Karpenter vs Cluster Autoscaler
          </h1>
          <p className="text-base text-slate-600 max-w-3xl leading-relaxed">
            Inject sudden pod spikes and traffic drops to watch Karpenter race Kubernetes Cluster Autoscaler in real
            time — comparing pending pod queues, node right-sizing, scale-down consolidation, and live monthly EC2 spend.
          </p>
        </header>

        <K8sAutoscalingSimulator />

        <article className="pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm max-w-4xl">
          <section className="p-5 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-bold text-slate-900 text-base">Need exact node counts or DaemonSet math?</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Calculate exact pods per node and stranded CPU/RAM with our static Kubernetes FinOps calculators.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                href="/tools/k8s-node-bin-packing"
                className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
              >
                K8s Bin Packing Calculator
              </Link>
              <Link
                href="/tools/k8s-karpenter-bin-packing-simulator"
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 text-slate-800 text-xs font-semibold hover:bg-slate-100"
              >
                Karpenter Cost Calculator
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
