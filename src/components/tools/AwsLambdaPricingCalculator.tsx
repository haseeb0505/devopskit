"use client";

import { useEffect, useState } from "react";
import { calculateLambda, type LambdaArchitecture } from "@/lib/calculators";
import { getNumericParam, getParam, setParams } from "@/hooks/useQueryParams";
import ShareBar from "./ShareBar";

const MEMORY_OPTIONS = [128, 256, 512, 1024, 1536, 2048, 3008, 4096, 6144, 8192, 10240];

const usd = (n: number) =>
  n >= 100 ? `$${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : `$${n.toFixed(2)}`;

export default function AwsLambdaPricingCalculator() {
  const [monthlyRequests, setMonthlyRequests] = useState(10_000_000);
  const [avgDurationMs, setAvgDurationMs] = useState(200);
  const [memoryMB, setMemoryMB] = useState(512);
  const [architecture, setArchitecture] = useState<LambdaArchitecture>("x86");
  const [ephemeralStorageMB, setEphemeralStorageMB] = useState(512);
  const [includeFreeTier, setIncludeFreeTier] = useState(true);

  useEffect(() => {
    setMonthlyRequests(getNumericParam("reqs", 10_000_000));
    setAvgDurationMs(getNumericParam("dur", 200));
    setMemoryMB(getNumericParam("mem", 512));
    setArchitecture(getParam("arch", "x86") === "arm" ? "arm" : "x86");
    setEphemeralStorageMB(getNumericParam("tmp", 512));
    setIncludeFreeTier(getParam("free", "1") !== "0");
  }, []);

  useEffect(() => {
    setParams({
      reqs: String(monthlyRequests),
      dur: String(avgDurationMs),
      mem: String(memoryMB),
      arch: architecture,
      tmp: String(ephemeralStorageMB),
      free: includeFreeTier ? "1" : "0",
    });
  }, [monthlyRequests, avgDurationMs, memoryMB, architecture, ephemeralStorageMB, includeFreeTier]);

  const inputs = { monthlyRequests, avgDurationMs, memoryMB, architecture, ephemeralStorageMB, includeFreeTier };
  const r = calculateLambda(inputs);
  const archLabel = architecture === "arm" ? "Arm (Graviton)" : "x86";
  const otherLabel = architecture === "arm" ? "x86" : "Arm (Graviton)";
  const archDelta = r.otherArchitectureMonthly - r.monthlyTotal;

  const markdownSnippet = [
    `### AWS Lambda Monthly Cost Estimate`,
    `**Workload:** ${monthlyRequests.toLocaleString()} req/mo | ${avgDurationMs} ms | ${memoryMB} MB | ${archLabel}\n`,
    `| Line item | Monthly |`,
    `| :--- | ---: |`,
    `| Requests | $${r.requestCost.toFixed(2)} |`,
    `| Duration (${Math.round(r.billableGbSeconds).toLocaleString()} billable GB-s) | $${r.durationCost.toFixed(2)} |`,
    `| Ephemeral storage | $${r.ephemeralStorageCost.toFixed(2)} |`,
    `| **Total** | **$${r.monthlyTotal.toFixed(2)}** |`,
    `| Same workload on ${otherLabel} | $${r.otherArchitectureMonthly.toFixed(2)} |`,
  ].join("\n");

  const archetypes = [
    { label: "Hobby API", sub: "800k • 100ms", v: [800_000, 100, 256] },
    { label: "SaaS backend", sub: "25M • 180ms", v: [25_000_000, 180, 1024] },
    { label: "Image worker", sub: "3M • 2.5s • 2GB", v: [3_000_000, 2500, 2048] },
  ] as const;

  return (
    <div className="space-y-8">
      <ShareBar title="AWS Lambda cost estimate" markdownSnippet={markdownSnippet} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Controls */}
        <div className="lg:col-span-6 space-y-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900 text-base">Lambda Workload</h2>
            <span className="text-xs text-amber-700 font-mono font-medium">us-east-1 rates</span>
          </div>

          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2">
              1-Click Workload Presets
            </span>
            <div className="grid grid-cols-3 gap-2">
              {archetypes.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  onClick={() => {
                    setMonthlyRequests(a.v[0]);
                    setAvgDurationMs(a.v[1]);
                    setMemoryMB(a.v[2]);
                  }}
                  className="px-2.5 py-2 text-left rounded-lg border border-slate-200 hover:border-amber-500 hover:bg-amber-50/50 transition-all text-xs"
                >
                  <div className="font-semibold text-slate-800">{a.label}</div>
                  <div className="text-[10px] text-slate-500">{a.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="reqs" className="text-slate-700 font-medium">Monthly Invocations</label>
                <span className="text-amber-700 font-mono font-semibold">{monthlyRequests.toLocaleString()}</span>
              </div>
              <input
                id="reqs"
                type="range"
                min={100_000}
                max={500_000_000}
                step={100_000}
                value={monthlyRequests}
                onChange={(e) => setMonthlyRequests(Number(e.target.value))}
                className="w-full accent-amber-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="dur" className="text-slate-700 font-medium">Avg Duration (billed per 1 ms)</label>
                <span className="text-amber-700 font-mono font-semibold">{avgDurationMs.toLocaleString()} ms</span>
              </div>
              <input
                id="dur"
                type="range"
                min={1}
                max={15_000}
                step={1}
                value={avgDurationMs}
                onChange={(e) => setAvgDurationMs(Number(e.target.value))}
                className="w-full accent-amber-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="mem" className="text-xs text-slate-700 font-medium block mb-1">Memory</label>
                <select
                  id="mem"
                  value={memoryMB}
                  onChange={(e) => setMemoryMB(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
                >
                  {MEMORY_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m.toLocaleString()} MB
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="tmp" className="text-xs text-slate-700 font-medium block mb-1">
                  Ephemeral /tmp (MB)
                </label>
                <input
                  id="tmp"
                  type="number"
                  min={512}
                  max={10240}
                  value={ephemeralStorageMB}
                  onChange={(e) => setEphemeralStorageMB(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Architecture">
              {(["x86", "arm"] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  role="radio"
                  aria-checked={architecture === a}
                  onClick={() => setArchitecture(a)}
                  className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-all ${
                    architecture === a
                      ? "border-amber-500 bg-amber-50 text-amber-800"
                      : "border-slate-200 text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {a === "arm" ? "Arm64 (Graviton)" : "x86_64"}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={includeFreeTier}
                onChange={(e) => setIncludeFreeTier(e.target.checked)}
                className="accent-amber-600"
              />
              Apply always-free tier (1M requests + 400,000 GB-s / month)
            </label>
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-6 space-y-6">
          <div className="p-6 rounded-2xl border border-amber-200 bg-amber-50/50 shadow-sm">
            <span className="text-xs font-mono text-amber-700 font-semibold block mb-1">
              Estimated monthly AWS Lambda bill ({archLabel})
            </span>
            <div className="text-4xl font-extrabold text-slate-900 font-mono">{usd(r.monthlyTotal)}</div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              {usd(r.costPerMillionRequests)} per 1M requests • {Math.round(r.totalGbSeconds).toLocaleString()} GB-s total
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-xs">
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-2.5 text-slate-600">Request charges ($0.20 / 1M)</td>
                  <td className="px-4 py-2.5 text-right font-mono text-slate-900">${r.requestCost.toFixed(2)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-slate-600">
                    Duration ({Math.round(r.billableGbSeconds).toLocaleString()} billable GB-s)
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-slate-900">${r.durationCost.toFixed(2)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-slate-600">Ephemeral storage above 512 MB</td>
                  <td className="px-4 py-2.5 text-right font-mono text-slate-900">
                    ${r.ephemeralStorageCost.toFixed(2)}
                  </td>
                </tr>
                <tr className="bg-slate-50 font-semibold">
                  <td className="px-4 py-2.5 text-slate-900">Total</td>
                  <td className="px-4 py-2.5 text-right font-mono text-slate-900">${r.monthlyTotal.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-sm flex items-center justify-between gap-4">
            <div>
              <span className="text-xs text-slate-500 uppercase font-mono tracking-wider">Same workload on {otherLabel}</span>
              <div className="text-lg font-bold text-slate-900 font-mono mt-0.5">{usd(r.otherArchitectureMonthly)}</div>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500 uppercase font-mono tracking-wider">
                {archDelta >= 0 ? "You save" : "Switching saves"}
              </span>
              <div className={`text-lg font-bold font-mono mt-0.5 ${archDelta >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                {usd(Math.abs(archDelta))} / mo
              </div>
            </div>
          </div>

          {/* Memory sweep: shows how memory size alone moves the bill */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 text-xs font-semibold text-slate-900">
              Monthly cost by memory size (same duration)
            </div>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Memory</th>
                  <th className="px-4 py-2 text-right font-medium">x86</th>
                  <th className="px-4 py-2 text-right font-medium">Arm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {[256, 512, 1024, 2048, 4096].map((m) => {
                  const x = calculateLambda({ ...inputs, memoryMB: m, architecture: "x86" });
                  return (
                    <tr key={m} className={m === memoryMB ? "bg-amber-50/60" : ""}>
                      <td className="px-4 py-2 text-slate-700">{m.toLocaleString()} MB</td>
                      <td className="px-4 py-2 text-right text-slate-900">{usd(x.monthlyTotal)}</td>
                      <td className="px-4 py-2 text-right text-slate-900">{usd(x.otherArchitectureMonthly)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="px-4 py-2.5 text-[11px] text-slate-500 border-t border-slate-100">
              Lambda allocates CPU in proportion to memory, so more memory often shortens duration. Test with AWS Lambda
              Power Tuning before downsizing.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
