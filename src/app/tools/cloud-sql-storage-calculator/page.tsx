import type { Metadata } from "next";
import ToolShell from "@/components/layout/ToolShell";
import CloudSqlStorageCalculator from "@/components/tools/CloudSqlStorageCalculator";
import { generateToolMetadata, generateStructuredData } from "@/lib/seo";

export const metadata: Metadata = generateToolMetadata(
  "Postgres & Cloud SQL Storage Cost Calculator",
  "Forecast 12-month disk growth, WAL backup retention footprints, and HA multi-zone replication storage bills. Free FinOps tool.",
  "cloud-sql-storage-calculator"
);

const faqs = [
  {
    question: "Why does High Availability (HA) double storage costs?",
    answer:
      "When enabling High Availability on Amazon RDS or Google Cloud SQL, the database provider provisions a standby instance in a secondary Availability Zone with synchronous block-level storage replication, effectively doubling your allocated disk gigabytes.",
  },
  {
    question: "Can you downscale disk size on managed Postgres?",
    answer:
      "On Google Cloud SQL and AWS RDS, storage auto-increases as disk fills up, but cannot be shrunk without dumping, provisioning a smaller instance, and restoring data, making storage forecasting critical.",
  },
  {
    question: "How are database backups billed?",
    answer:
      "Automated backups and Write-Ahead Log (WAL) archives are billed per GB-month at cold storage rates (typically $0.08 to $0.095/GB-mo), proportional to retention days and transaction write volume.",
  },
];

export default function CloudSqlStoragePage() {
  const structuredData = generateStructuredData(
    "Managed Postgres Storage Cost Calculator",
    "Model managed database storage consumption, high availability disk replication, and backup retention expenses.",
    "cloud-sql-storage-calculator",
    faqs
  );

  return (
    <ToolShell
      slug="cloud-sql-storage-calculator"
      title="Managed Postgres & Cloud SQL Storage Calculator"
      description="Forecast 12-month database storage trajectory, High Availability (HA) disk replication, and automated backup retention expenses."
      category="Cloud FinOps"
      categoryHref="/#cloud-finops"
      badge="12-Month Projection"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={structuredData}
      />

      <CloudSqlStorageCalculator />

      {/* Authoritative Technical Guide & Princeton GEO Benchmark Table */}
      <article className="mt-16 pt-12 border-t border-slate-200 text-slate-700 leading-relaxed space-y-8 text-sm">
        {/* Static HTML Table for Zero-JS AI Bot Extraction */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-4 border-b border-slate-200">
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Managed Database Storage & Backup Rates Benchmark (2026)
              </h3>
              <p className="text-xs text-slate-500">
                Comparison of base SSD storage and automated backup retention fees across major managed cloud engines.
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
                  <th className="py-2 pr-3">Cloud Database Engine</th>
                  <th className="py-2 px-3">Base Storage / GB-mo</th>
                  <th className="py-2 px-3">Backup Storage / GB-mo</th>
                  <th className="py-2 px-3">Storage Shrink Support?</th>
                  <th className="py-2 px-3">Free Backup Quota</th>
                  <th className="py-2 pl-3">Official Docs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-600">
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">AWS RDS (gp3 SSD)</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">$0.115</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">$0.095</td>
                  <td className="py-2.5 px-3 text-rose-600 font-medium">No (One-way)</td>
                  <td className="py-2.5 px-3">100% of Provisioned DB</td>
                  <td className="py-2.5 pl-3">
                    <a href="https://aws.amazon.com/rds/pricing/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                      AWS RDS Docs ↗
                    </a>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">Google Cloud SQL (SSD)</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">$0.170</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">$0.080</td>
                  <td className="py-2.5 px-3 text-rose-600 font-medium">No (One-way)</td>
                  <td className="py-2.5 px-3">None included</td>
                  <td className="py-2.5 pl-3">
                    <a href="https://cloud.google.com/sql/pricing" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                      Google Cloud Docs ↗
                    </a>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">Amazon Aurora (I/O-Optimized)</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">$0.225</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">$0.021</td>
                  <td className="py-2.5 px-3 text-emerald-600 font-medium">Yes (Auto-dynamic)</td>
                  <td className="py-2.5 px-3">1 day continuous</td>
                  <td className="py-2.5 pl-3">
                    <a href="https://aws.amazon.com/rds/aurora/pricing/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                      Aurora Docs ↗
                    </a>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            The One-Way Street of Managed Database Storage
          </h2>
          <p>
            Managed relational database services like AWS RDS for PostgreSQL and
            Google Cloud SQL abstract away manual backups, operating system
            patching, and replication. However, storage management contains a
            notorious FinOps trap: storage autoscaling is strictly one-way on
            block-backed engines. Once a database auto-expands from 100 GB to
            500 GB during a temporary index rebuild, bulk migration, or vacuum
            backlog, you will continue paying for 500 GB—doubled to 1,000 GB in
            Multi-AZ High Availability—until you perform a full logical dump and
            restore to a smaller instance.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
              <h3 className="font-bold text-slate-900 text-sm">WAL Logs &amp; MVCC Table Bloat</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Write-heavy PostgreSQL workloads accumulate dead tuples and
                Write-Ahead Log (WAL) segments faster than raw row counts suggest.
                Tuning <code>autovacuum</code> thresholds, monitoring unused
                indexes, and archiving cold time-series partitions to S3 or Parquet
                prevents unexpected storage auto-expansion events.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
              <h3 className="font-bold text-slate-900 text-sm">Right-Sizing Backup Retention &amp; IOPS</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                On AWS RDS, automated backup storage up to 100% of your provisioned
                DB size is included at no extra cost, while snapshots beyond that
                quota bill at $0.095/GB-mo. Audit orphaned manual snapshots monthly
                and prefer <code>gp3</code> over legacy <code>gp2</code> to decouple
                baseline IOPS from disk size.
              </p>
            </div>
          </div>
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
