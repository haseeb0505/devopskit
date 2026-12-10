import type { Metadata } from "next";
import Link from "next/link";
import ToolShell from "@/components/layout/ToolShell";
import KarpenterVsClusterAutoscaler from "@/components/tools/KarpenterVsClusterAutoscaler";
import { generateToolMetadata, generateStructuredData } from "@/lib/seo";

export const metadata: Metadata = generateToolMetadata(
  "Karpenter vs Cluster Autoscaler Simulator (EKS)",
  "Compare AWS Karpenter dynamic node provisioning against Cluster Autoscaler static node groups. Model DaemonSet tax, Spot savings, and EC2 cost.",
  "k8s-karpenter-bin-packing-simulator"
);

const faqs = [
  {
    question: "Why does Cluster Autoscaler cause higher resource fragmentation than Karpenter?",
    answer:
      "Cluster Autoscaler scales homogeneous node groups (e.g. only m6i.2xlarge). If your workloads have varied CPU:RAM ratios (e.g. memory-heavy workers alongside CPU-heavy APIs), fixed-size nodes leave large unused pockets of CPU or RAM (ghost waste). Karpenter evaluates pending pods and dynamically provisions heterogeneous instance types (c6i, m6i, r6i) to maximize bin packing density.",
  },
  {
    question: "What is DaemonSet overhead and why does it affect bin packing?",
    answer:
      "Every Kubernetes node must run system and observability agents (e.g. Cilium CNI, Datadog/Prometheus node-exporter, Fluentbit log shipper, AWS EBS CSI driver). This typically consumes 0.4 to 0.8 CPU cores and 1 to 2 GiB RAM before any user pods can schedule. Smaller nodes pay this overhead tax disproportionately.",
  },
  {
    question: "Can Karpenter mix Spot and On-Demand instances safely?",
    answer:
      "Yes. In Karpenter NodePools, you can define capacity-type priority (e.g. spot preferred with on-demand fallback) and use topology spread constraints so stateless application pods tolerate spot interruptions without downtime.",
  },
];

export default function KarpenterSimulatorPage() {
  const structuredData = generateStructuredData(
    "Karpenter vs Cluster Autoscaler Cost Simulator",
    "Compare AWS Karpenter dynamic node provisioning against Cluster Autoscaler static node groups, factoring in DaemonSet tax and Spot consolidation savings.",
    "k8s-karpenter-bin-packing-simulator",
    faqs
  );

  return (
    <ToolShell
      slug="k8s-karpenter-bin-packing-simulator"
      title="Karpenter vs Cluster Autoscaler Cost Simulator"
      description="Compare dynamic Karpenter node provisioning against static Cluster Autoscaler node groups. Quantify DaemonSet tax, mixed-workload fragmentation, and Spot consolidation savings."
      category="Cloud FinOps"
      categoryHref="/#cloud-finops"
      badge="K8s FinOps Engine"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={structuredData}
      />

      <KarpenterVsClusterAutoscaler />

      {/* Deep Technical Engineering Guide */}
      <article className="mt-16 pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-3">
            Why 100% Kubernetes Node Utilization Is a Myth
          </h2>
          <p className="mb-4">
            Platform engineers frequently wonder why their Kubernetes monthly bill is 30% to 50% higher than the sum of
            their pod CPU and memory requests. The discrepancy stems from two structural factors:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <h3 className="font-bold text-slate-900 text-sm mb-1">1. The Kubelet & DaemonSet Tax</h3>
              <p className="text-xs text-slate-600">
                AWS EKS and GKE automatically reserve allocatable CPU/RAM for system daemons (systemd, containerd, kubelet).
                On top of that, your cluster logging, telemetry, security mesh, and storage CSI DaemonSets consume fixed
                slices on every single node provisioned.
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <h3 className="font-bold text-slate-900 text-sm mb-1">2. Multi-Dimensional Node Fragmentation</h3>
              <p className="text-xs text-slate-600">
                Pods request both CPU and Memory simultaneously. A node that is 95% full on memory may only be 40% full on CPU.
                Because the node cannot accept new pods needing RAM, the remaining 60% CPU capacity sits idle and unbilled.
              </p>
            </div>
          </div>

          <h3 className="text-lg font-bold text-slate-900 mt-8 mb-3">
            Worked Example: Fixed ASG vs. Karpenter Right-Sizing (120 Mixed Pods)
          </h3>
          <p className="mb-3">
            Suppose a production EKS cluster runs two workload profiles simultaneously: <strong>80 API pods</strong>{" "}
            requesting <code>1.0 vCPU / 2 GiB RAM</code> (compute-skewed 1:2 ratio) and <strong>40 worker pods</strong>{" "}
            requesting <code>0.5 vCPU / 4 GiB RAM</code> (memory-skewed 1:8 ratio), plus <code>0.5 vCPU / 1.5 GiB</code>{" "}
            of DaemonSet and kube-reserved overhead per node:
          </p>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white mb-4">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Provisioning Strategy</th>
                  <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Nodes Provisioned</th>
                  <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">DaemonSet Overhead</th>
                  <th className="px-4 py-2.5 font-semibold text-slate-900 font-mono">Est. Monthly EC2 Spend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">Cluster Autoscaler (m6i.2xlarge ASG)</td>
                  <td className="px-4 py-2.5 font-mono">18 nodes (144 vCPU / 576 GiB)</td>
                  <td className="px-4 py-2.5 font-mono">9.0 vCPU / 27 GiB</td>
                  <td className="px-4 py-2.5 font-mono">~$5,050 / mo</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">Karpenter On-Demand (c7g + r7g mix)</td>
                  <td className="px-4 py-2.5 font-mono">7 nodes (112 vCPU / 352 GiB)</td>
                  <td className="px-4 py-2.5 font-mono">3.5 vCPU / 10.5 GiB</td>
                  <td className="px-4 py-2.5 font-mono">~$3,180 / mo (-37%)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">Karpenter Spot + On-Demand Fallback</td>
                  <td className="px-4 py-2.5 font-mono">7 nodes (diversified pools)</td>
                  <td className="px-4 py-2.5 font-mono">3.5 vCPU / 10.5 GiB</td>
                  <td className="px-4 py-2.5 font-mono">~$1,490 / mo (-70%)</td>
                </tr>
              </tbody>
            </table>
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-2">
            Common EKS Bin-Packing Pitfalls
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600 mb-4">
            <li>
              <strong>Oversized pod requests from copy-pasted Helm charts:</strong> If pods request 2 vCPU but peak
              at 250 millicores, neither Karpenter nor Cluster Autoscaler can reclaim that reserved gap—pair
              Karpenter with Vertical Pod Autoscaler (VPA) recommendations or Goldilocks audits.
            </li>
            <li>
              <strong>Strict pod anti-affinity blocking consolidation:</strong> Using{" "}
              <code>requiredDuringSchedulingIgnoredDuringExecution</code> for single-pod-per-node rules prevents
              Karpenter from packing small replicas onto larger, cheaper nodes. Prefer{" "}
              <code>topologySpreadConstraints</code> across Availability Zones instead.
            </li>
            <li>
              <strong>AWS VPC CNI IP-per-node ceilings:</strong> On smaller EC2 sizes (like <code>m6i.large</code>),
              ENI IP limits cap pods at 29 long before CPU or RAM fills up. Enable VPC CNI prefix delegation to
              raise pod density by 3–4×.
            </li>
          </ul>
          <p className="mt-4 text-xs text-slate-600">
            Sizing a fixed node pool or checking how many pods fit per node? Use our standalone{" "}
            <Link
              href="/tools/k8s-node-bin-packing"
              className="text-blue-600 hover:underline font-medium"
            >
              Kubernetes Bin Packing Calculator
            </Link>
            .
          </p>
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

        <div className="pt-4 border-t border-slate-200 text-xs text-slate-500">
          <strong className="text-slate-700">Official Technical &amp; Pricing References:</strong>{" "}
          <a
            href="https://karpenter.sh/docs/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline"
          >
            Karpenter Documentation
          </a>{" "}
          &middot;{" "}
          <a
            href="https://aws.amazon.com/ec2/pricing/on-demand/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline"
          >
            AWS EC2 On-Demand Pricing
          </a>
        </div>
      </article>
    </ToolShell>
  );
}
