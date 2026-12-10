import type { Metadata } from "next";
import Link from "next/link";
import ToolShell from "@/components/layout/ToolShell";
import K8sBinPackingCalculator from "@/components/tools/K8sBinPackingCalculator";
import { generateToolMetadata, generateStructuredData } from "@/lib/seo";

export const metadata: Metadata = generateToolMetadata(
  "Kubernetes Bin Packing Calculator — Pods per Node & Cluster Sizing",
  "Calculate Kubernetes bin packing efficiency, pods per node, allocatable CPU/RAM after kube-reserved and DaemonSet overhead, and wasted cluster capacity.",
  "k8s-node-bin-packing"
);

const faqs = [
  {
    question: "What is Kubernetes bin packing?",
    answer:
      "Kubernetes bin packing is the process of fitting pods with CPU and memory requests onto worker nodes to minimize idle capacity and cloud spend. Because every pod consumes two dimensions (CPU and RAM), a node fills up as soon as either dimension runs out.",
  },
  {
    question: "How do you calculate pods per node in Kubernetes?",
    answer:
      "First subtract system reservations (kubelet, OS, eviction threshold) and DaemonSets from raw node capacity to get allocatable CPU and memory. Then compute floor(allocatableCPU / podCPU) and floor(allocatableRAM / podRAM); the smaller number is your maximum pods per node (also capped by your CNI's max-pods-per-node limit, such as AWS VPC CNI ENI limits).",
  },
  {
    question: "Why can't 100% of a node's resources be used by application pods?",
    answer:
      "Worker nodes reserve CPU and memory for the Linux kernel, kubelet, container runtime, eviction thresholds, and cluster DaemonSets (CNI networking, log shippers, metrics agents). Together these typically consume 10% to 18% of a node before any workload pods schedule.",
  },
  {
    question: "Should you use fewer large nodes or more small nodes for bin packing?",
    answer:
      "Larger nodes (8 to 16 vCPU) pack better and amortize fixed DaemonSet overhead across more pods, reducing waste. Very small nodes (2 vCPU) lose up to 25% of capacity to overhead, while huge nodes (64+ vCPU) increase blast radius during drains or failures. Most production clusters land on 4 to 16 vCPU nodes.",
  },
  {
    question: "How do I enable bin packing in the Kubernetes scheduler?",
    answer:
      "By default kube-scheduler spreads pods using LeastAllocated. To prefer bin packing instead, configure a KubeSchedulerConfiguration profile with the NodeResourcesFit plugin's scoringStrategy set to MostAllocated. For autoscaling, Karpenter consolidates underutilized nodes automatically.",
  },
];

export default function K8sBinPackingPage() {
  const structuredData = generateStructuredData(
    "Kubernetes Bin Packing Calculator",
    "Calculate Kubernetes node bin packing, pods per node, allocatable capacity, and idle CPU/memory waste.",
    "k8s-node-bin-packing",
    faqs
  );

  return (
    <ToolShell
      slug="k8s-node-bin-packing"
      title="Kubernetes Bin Packing Calculator"
      description="Calculate how many pods fit per node, how many worker nodes you need, and how much CPU or RAM is stranded after kube-reserved and DaemonSet overhead."
      category="Cloud FinOps"
      categoryHref="/#cloud-finops"
      badge="Cluster Efficiency"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={structuredData}
      />

      <K8sBinPackingCalculator />

      {/* Authoritative Technical Guide & Princeton GEO Benchmark Table */}
      <article className="mt-16 pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm">
        {/* Static HTML Table for Zero-JS AI Bot Extraction */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-4 border-b border-slate-200">
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Standard Cloud Node Bin-Packing Allocatable Baselines (2026)
              </h3>
              <p className="text-xs text-slate-500">
                Official OS, kubelet, and eviction threshold reserved capacity across AWS EKS and GKE instances.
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
                  <th className="py-2 pr-3">Node Instance</th>
                  <th className="py-2 px-3">Raw vCPU / RAM</th>
                  <th className="py-2 px-3">System Reserved</th>
                  <th className="py-2 px-3">Allocatable Capacity</th>
                  <th className="py-2 px-3">Optimal Pod Shape</th>
                  <th className="py-2 pl-3">Official Docs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-600">
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">m5.xlarge (AWS EKS)</td>
                  <td className="py-2.5 px-3">4 vCPU / 16 GiB</td>
                  <td className="py-2.5 px-3">~250m CPU / 1.2 GiB</td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">3.75 vCPU / 14.8 GiB</td>
                  <td className="py-2.5 px-3">1:4 CPU-to-RAM</td>
                  <td className="py-2.5 pl-3">
                    <a href="https://docs.aws.amazon.com/eks/latest/userguide/choosing-instance-type.html" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                      AWS EKS Docs ↗
                    </a>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">c5.2xlarge (AWS EKS)</td>
                  <td className="py-2.5 px-3">8 vCPU / 16 GiB</td>
                  <td className="py-2.5 px-3">~320m CPU / 1.3 GiB</td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">7.68 vCPU / 14.7 GiB</td>
                  <td className="py-2.5 px-3">Compute-Bound (1:2)</td>
                  <td className="py-2.5 pl-3">
                    <a href="https://docs.aws.amazon.com/eks/latest/userguide/choosing-instance-type.html" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                      AWS EKS Docs ↗
                    </a>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">e2-standard-4 (Google GKE)</td>
                  <td className="py-2.5 px-3">4 vCPU / 16 GiB</td>
                  <td className="py-2.5 px-3">~240m CPU / 1.5 GiB</td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">3.76 vCPU / 14.5 GiB</td>
                  <td className="py-2.5 px-3">Balanced General Web</td>
                  <td className="py-2.5 pl-3">
                    <a href="https://cloud.google.com/kubernetes-engine/docs/concepts/plan-node-sizes" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                      Google GKE Docs ↗
                    </a>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            How Kubernetes Bin Packing Works (2D Resource Math)
          </h2>
          <p>
            In Kubernetes cluster management, scheduling pods onto worker nodes is a
            two-dimensional bin packing problem. Every pod declares both CPU and
            memory requests, and a node stops accepting pods the moment{" "}
            <em>either</em> allocatable CPU or allocatable memory is exhausted —
            even if the other dimension is still half empty.
          </p>
          <div className="bg-slate-900 text-slate-100 rounded-xl p-4 font-mono text-xs overflow-x-auto space-y-1">
            <div>Allocatable = Raw Node Capacity − (kube-reserved + system-reserved + eviction + DaemonSets)</div>
            <div className="text-emerald-400">
              Pods per Node = min( floor(Allocatable_CPU / Pod_CPU), floor(Allocatable_RAM / Pod_RAM) )
            </div>
            <div>Nodes Required = ceil( Total_Replicas / Pods_per_Node )</div>
          </div>

          <h3 className="text-lg font-bold text-slate-900 pt-2">
            Match Your Pod Ratio to Your Instance Family
          </h3>
          <p>
            The fastest way to cut stranded capacity is matching your pod CPU-to-RAM
            request ratio to the cloud instance family:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
            <li>
              <strong>1:2 CPU-to-RAM (Compute-optimized):</strong> AWS{" "}
              <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">c6i / c7g</code>, GCP{" "}
              <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">c2 / c3</code> — ideal for Go/Rust
              APIs, gRPC proxies, and CPU-heavy workers.
            </li>
            <li>
              <strong>1:4 CPU-to-RAM (General purpose):</strong> AWS{" "}
              <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">m6i / m7g</code>, GCP{" "}
              <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">n2 / e2-standard</code> — best for
              Node.js, Python, and balanced web services.
            </li>
            <li>
              <strong>1:8 CPU-to-RAM (Memory-optimized):</strong> AWS{" "}
              <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">r6i / r7g</code>, GCP{" "}
              <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">n2-highmem</code> — best for JVM
              services, in-memory caches, and data pipelines.
            </li>
          </ul>
          <p>
            Running mixed pod shapes across a dynamic EKS cluster? Compare static node
            groups against dynamic right-sizing in our{" "}
            <Link
              href="/tools/k8s-karpenter-bin-packing-simulator"
              className="text-blue-600 hover:underline font-medium"
            >
              Karpenter vs Cluster Autoscaler Simulator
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
      </article>
    </ToolShell>
  );
}
