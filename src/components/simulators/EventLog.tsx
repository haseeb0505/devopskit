"use client";

import type { SimEvent } from "@/lib/simulators/kvCacheBatching";

function formatClock(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, "0")}`;
}

export default function EventLog({ events, dark = true }: { events: SimEvent[]; dark?: boolean }) {
  return (
    <div
      className={`rounded-xl border p-4 space-y-2.5 ${
        dark ? "bg-[#0d1526] border-slate-800 text-slate-200" : "bg-white border-slate-200 text-slate-800"
      }`}
    >
      <div className="flex items-center justify-between">
        <h3 className={`text-xs font-bold tracking-wide ${dark ? "text-slate-100" : "text-slate-900"}`}>
          What just happened
        </h3>
        <span className="text-[10px] font-mono text-slate-500">live event feed</span>
      </div>

      {events.length === 0 ? (
        <p className="text-xs text-slate-500 py-3">Waiting for simulation events...</p>
      ) : (
        <ul className={`divide-y text-xs ${dark ? "divide-slate-800/80" : "divide-slate-100"} max-h-40 overflow-y-auto pr-1`}>
          {events.slice(0, 8).map((ev) => {
            const dot =
              ev.kind === "error"
                ? "bg-rose-500"
                : ev.kind === "warn"
                  ? "bg-amber-400"
                  : ev.kind === "success"
                    ? "bg-emerald-400"
                    : "bg-sky-400";
            return (
              <li key={ev.id} className="py-1.5 flex items-start gap-2.5">
                <span className="font-mono text-[11px] text-slate-500 shrink-0 tabular-nums">
                  {formatClock(ev.timeSec)}
                </span>
                <span className={`h-1.5 w-1.5 rounded-full mt-1.5 shrink-0 ${dot}`} />
                <span className={dark ? "text-slate-300" : "text-slate-700"}>{ev.text}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
