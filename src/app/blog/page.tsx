import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Sparkles } from "lucide-react";
import { BLOG_POSTS, blogHref } from "@/config/blog";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Engineering Blog: Cloud FinOps & AI Infra Guides",
  description:
    "Deep-dive engineering guides on vLLM KV cache batching, AWS NAT Gateway egress traps, Lambda Arm64 vs Cloud Run concurrency, and cloud cost optimization — each with an embedded live 3D/2D simulator.",
  alternates: { canonical: `${siteConfig.url}/blog` },
};

export default function BlogIndexPage() {
  return (
    <div className="bg-slate-50 min-h-screen py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <header className="border-b border-slate-200 pb-8 max-w-3xl space-y-3">
          <p className="text-xs font-mono font-semibold uppercase tracking-widest text-blue-600 inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5" /> Engineering Blog · Interactive FinOps Guides
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Cloud FinOps &amp; AI Infrastructure Deep Dives
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            No fluff, no generic pricing recaps — every article pairs production formulas and Terraform/CLI fixes with
            an embedded live 3D/2D simulator so you can verify the math yourself.
          </p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {BLOG_POSTS.map((post) => (
            <Link
              key={post.slug}
              href={blogHref(post.slug)}
              className="group rounded-xl border border-slate-200 bg-white overflow-hidden hover:border-slate-400 hover:shadow-sm transition-all flex flex-col justify-between"
            >
              <div>
                <div className="aspect-video w-full overflow-hidden bg-slate-950 border-b border-slate-200">
                  <img
                    src={post.heroImage}
                    alt={post.heroAlt}
                    width={1200}
                    height={675}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    loading="lazy"
                  />
                </div>
                <div className="p-6 pb-0">
                  <div className="flex items-center justify-between gap-2 mb-3 text-[11px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold border border-blue-200/70">
                      {post.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Clock className="h-3 w-3" /> {post.readTimeMin} min read
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug mb-2.5">
                    {post.title}
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed mb-5">{post.description}</p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-4 border-t border-slate-100 space-y-3">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-md">
                  <Sparkles className="h-3 w-3" /> Includes Live 3D/2D Simulator
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-mono">{post.publishedAt}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-blue-600">
                    Read Guide <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
