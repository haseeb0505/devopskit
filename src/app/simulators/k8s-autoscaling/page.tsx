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
    "Watch Karpenter race Kubernetes Cluster Autoscaler under live pod spikes. Compare provisioning latency, idle cooldown waste, Spot sizing, and EKS cost.",
  alternates: { canonical: url },
  openGraph: {
    title: "K8s Autoscaling Simulator: Karpenter vs CA | DevOpsKit",
    description:
      "Interactive EKS autoscaling simulation comparing Karpenter right-sizing & consolidation against Cluster Autoscaler node groups with live $/month telemetry.",
    url,
    type: "website",
    images: [{ url: `${siteConfig.url}/og-default.jpg`, width: 1200, height: 675, alt: "Kubernetes Autoscaling Simulator" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "K8s Autoscaling Simulator: Karpenter vs CA | DevOpsKit",
    description:
      "Interactive EKS autoscaling simulation comparing Karpenter right-sizing & consolidation against Cluster Autoscaler node groups with live $/month telemetry.",
    images: [`${siteConfig.url}/og-default.jpg`],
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
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              Karpenter vs. Cluster Autoscaler: Provisioning Speed &amp; Bin-Packing Economics
            </h2>
            <p>
              Kubernetes Cluster Autoscaler scales pre-configured AWS Auto Scaling Groups (ASGs) of uniform instance
              types. When pod CPU-to-memory ratios shift or traffic drops, Cluster Autoscaler leaves stranded capacity
              behind and waits through conservative 10-minute cooldown timers before draining underutilized nodes.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
                <h3 className="font-bold text-slate-900 text-sm">Direct EC2 Fleet Right-Sizing</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Karpenter inspects unschedulable pod constraints directly and launches the exact EC2 instance family
                  (compute-optimized <code>c7g</code>, balanced <code>m7g</code>, or memory-optimized <code>r7g</code>)
                  and size that minimizes cost per allocatable pod—typically scheduling pods in 30–50 seconds instead of
                  2–4 minutes.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
                <h3 className="font-bold text-slate-900 text-sm">Active Consolidation &amp; DaemonSet Tax</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Every additional node duplicates kube-reserved overhead and DaemonSet pods (Fluent Bit, Datadog,
                  cilium/aws-node). Karpenter&apos;s continuous consolidation replaces fragmented small nodes with
                  right-sized instances and respects <code>PodDisruptionBudget</code> rules so cost drops quickly after
                  traffic peaks subside.
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              Architectural Comparison: Cluster Autoscaler vs. Karpenter
            </h2>
            <p>
              The savings shown in the live race above come from four structural differences in how each autoscaler
              interacts with AWS EC2 and the Kubernetes scheduler:
            </p>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Dimension</th>
                    <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Cluster Autoscaler (ASG)</th>
                    <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Karpenter (EC2 Fleet)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Node Boot Latency</td>
                    <td className="px-4 py-2.5 font-mono">120–240 seconds</td>
                    <td className="px-4 py-2.5 font-mono">30–50 seconds</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Instance Selection</td>
                    <td className="px-4 py-2.5 font-mono">Fixed per ASG (e.g. m6i.xlarge)</td>
                    <td className="px-4 py-2.5 font-mono">Dynamic across 40+ families/sizes</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Scale-Down Behavior</td>
                    <td className="px-4 py-2.5 font-mono">10-min cooldown, &lt;50% threshold</td>
                    <td className="px-4 py-2.5 font-mono">Continuous replace &amp; empty-node drain</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Spot Interruption Handling</td>
                    <td className="px-4 py-2.5 font-mono">Requires Node Termination Handler</td>
                    <td className="px-4 py-2.5 font-mono">Native SQS 2-min pre-drain &amp; fallback</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              <strong>Worked Example:</strong> A cluster running 60 microservices pods (each requesting 1.5 vCPU and
              2 GiB RAM) on a fixed <code>m6i.xlarge</code> ASG (4 vCPU / 16 GiB) fits only 2 pods per node after
              kube-reserved and DaemonSet overhead—requiring <strong>30 nodes</strong> (~$4,200/mo On-Demand) with
              over 65% of RAM stranded unused. Karpenter observes the CPU-heavy ratio and provisions compute-optimized{" "}
              <code>c7g.4xlarge</code> or <code>c7g.8xlarge</code> Graviton nodes, packing all 60 pods onto roughly{" "}
              <strong>6–7 nodes</strong> for ~$1,950/mo—cutting compute waste by more than 50% without even using Spot.
            </p>
            <h3 className="text-base font-bold text-slate-900 pt-1">
              Production Guardrails for Karpenter NodePools
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
              <li>
                <strong>Set disruption budgets on NodePools:</strong> Configure <code>disruption.budgets</code>{" "}
                (e.g., <code>nodes: &quot;10%&quot;</code>) so consolidation never drains too many nodes simultaneously
                during daytime traffic drops.
              </li>
              <li>
                <strong>Separate stateful and stateless workloads:</strong> Keep databases, Redis, or long-running
                batch jobs on a <code>WhenEmpty</code> consolidation policy, while allowing stateless APIs to use{" "}
                <code>WhenEmptyOrUnderutilized</code>.
              </li>
              <li>
                <strong>Prefer price-capacity-optimized Spot diversification:</strong> Allow at least 15–20 instance
                types across multiple generations (<code>c6i</code>, <code>c7i</code>, <code>c7g</code>, <code>m7g</code>)
                so Karpenter always has deep Spot pools available during regional spikes.
              </li>
            </ul>
          </section>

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
