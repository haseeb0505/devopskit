import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getTool, toolHref } from "@/config/tools";

/** Server-rendered "Related tools" block — plain links bots can crawl. */
export default function RelatedTools({ slug }: { slug: string }) {
  const related = (getTool(slug)?.related ?? [])
    .map(getTool)
    .filter((t) => t !== undefined);

  if (related.length === 0) return null;

  return (
    <section className="mt-16 pt-10 border-t border-slate-200" aria-labelledby="related-tools">
      <h2 id="related-tools" className="text-lg font-bold text-slate-900 mb-4">
        Related calculators
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {related.map((tool) => (
          <Link
            key={tool.slug}
            href={toolHref(tool.slug)}
            className="group p-4 rounded-xl border border-slate-200 bg-white hover:border-blue-300 hover:shadow-sm transition-all"
          >
            <div className="flex items-center gap-2 mb-1.5">
              <tool.icon className="h-4 w-4 text-blue-600 shrink-0" />
              <span className="text-sm font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                {tool.title}
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{tool.tagline}</p>
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-600">
              Open <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
