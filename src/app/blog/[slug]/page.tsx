import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, ChevronRight, Clock, Sparkles, Terminal } from "lucide-react";
import { BLOG_POSTS, blogHref, getBlogPost } from "@/config/blog";
import { siteConfig } from "@/config/site";
import { toolHref } from "@/config/tools";
import { simulatorHref } from "@/config/simulators";
import EmbedButton from "@/components/tools/EmbedButton";
import RichText from "@/components/ui/RichText";
import KvCacheBatchingSimulator from "@/components/simulators/KvCacheBatchingSimulator";
import NatGatewayPacketSimulator from "@/components/simulators/NatGatewayPacketSimulator";
import ServerlessConcurrencySimulator from "@/components/simulators/ServerlessConcurrencySimulator";
import PromptCachingSimulator from "@/components/simulators/PromptCachingSimulator";
import K8sAutoscalingSimulator from "@/components/simulators/K8sAutoscalingSimulator";
import MultiAzLoadBalancerSimulator from "@/components/simulators/MultiAzLoadBalancerSimulator";
import CdnEgressFlowSimulator from "@/components/simulators/CdnEgressFlowSimulator";
import RateLimiterRetryStormSimulator from "@/components/simulators/RateLimiterRetryStormSimulator";

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return {};
  const url = `${siteConfig.url}${blogHref(post.slug)}`;
  const ogImage = post.heroImage.endsWith(".svg")
    ? `${siteConfig.url}/og-default.jpg`
    : `${siteConfig.url}${post.heroImage}`;
  return {
    title: post.shortTitle,
    description: post.description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description: post.description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      images: [{ url: ogImage, width: 1200, height: 675, alt: post.heroAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: [ogImage],
    },
  };
}

function renderInlineSimulator(slug: string) {
  switch (slug) {
    case "llm-kv-cache-batching":
      return (
        <Suspense fallback={<div className="h-[520px] rounded-2xl bg-slate-900 animate-pulse" />}>
          <KvCacheBatchingSimulator />
        </Suspense>
      );
    case "aws-nat-gateway-flow":
      return <NatGatewayPacketSimulator />;
    case "serverless-concurrency":
      return <ServerlessConcurrencySimulator />;
    case "prompt-caching-prefix":
      return <PromptCachingSimulator />;
    case "k8s-autoscaling":
      return <K8sAutoscalingSimulator />;
    case "multi-az-load-balancing":
      return <MultiAzLoadBalancerSimulator />;
    case "cdn-cloud-egress-flow":
      return <CdnEgressFlowSimulator />;
    case "rate-limiter-retry-storm":
      return <RateLimiterRetryStormSimulator />;
    default:
      return null;
  }
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) notFound();

  const url = `${siteConfig.url}${blogHref(post.slug)}`;
  const schemaImage = post.heroImage.endsWith(".svg")
    ? `${siteConfig.url}/og-default.jpg`
    : `${siteConfig.url}${post.heroImage}`;
  const otherPosts = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: post.title,
        description: post.description,
        image: schemaImage,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        mainEntityOfPage: url,
        author: {
          "@type": "Organization",
          name: siteConfig.shortName,
          url: siteConfig.url,
        },
        publisher: {
          "@type": "Organization",
          name: siteConfig.shortName,
          url: siteConfig.url,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${siteConfig.url}/blog` },
          { "@type": "ListItem", position: 3, name: post.shortTitle, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: post.faqs.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      },
    ],
  };

  return (
    <div className="bg-slate-50 min-h-screen py-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-2 text-xs text-slate-500 font-mono">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <Link href="/blog" className="hover:text-blue-600">Blog</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium truncate">{post.shortTitle}</span>
        </nav>

        {/* Article Header */}
        <header className="max-w-4xl border-b border-slate-200 pb-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono">
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
              {post.category}
            </span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Clock className="h-3.5 w-3.5" /> {post.readTimeMin} min read
            </span>
            <span className="text-slate-400">· Published {post.publishedAt}</span>
            {post.updatedAt !== post.publishedAt && (
              <span className="text-slate-400">· Updated {post.updatedAt}</span>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {post.title}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">{post.description}</p>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600"
              >
                #{tag}
              </span>
            ))}
          </div>

          <figure className="pt-3">
            <div className="aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-sm">
              <img
                src={post.heroImage}
                alt={post.heroAlt}
                width={1200}
                height={675}
                fetchPriority="high"
                className="w-full h-full object-cover"
              />
            </div>
          </figure>
        </header>

        {/* Key Takeaways Box */}
        <section className="max-w-4xl rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-900">
            TL;DR — Key Engineering Takeaways
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-700">
            {post.takeaways.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  <RichText text={item} />
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Embedded Interactive 3D/2D Simulator */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-mono font-semibold uppercase tracking-wider text-blue-600 inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" /> Interactive Lab
              </p>
              <h2 className="text-xl font-bold text-slate-900">{post.simulatorTitle}</h2>
              <p className="text-xs text-slate-600 mt-0.5">{post.simulatorCaption}</p>
            </div>
            <div className="flex items-center gap-2">
              <EmbedButton slug={post.simulatorSlug} />
              <Link
                href={simulatorHref(post.simulatorSlug)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:border-slate-400 text-xs font-semibold text-slate-700"
              >
                Full Screen ↗
              </Link>
            </div>
          </div>
          {renderInlineSimulator(post.simulatorSlug)}
        </section>

        {/* Article Body Sections */}
        <article className="max-w-4xl space-y-10 text-slate-700 leading-relaxed">
          {post.sections.map((sec) => (
            <section key={sec.id} id={sec.id} className="space-y-4">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">{sec.heading}</h2>

              {sec.paragraphs.map((p, idx) => (
                <p key={idx} className="text-[15px] leading-relaxed text-slate-700">
                  <RichText text={p} />
                </p>
              ))}

              {sec.bullets && sec.bullets.length > 0 && (
                <ul className="list-disc pl-5 space-y-2 text-[15px] text-slate-700">
                  {sec.bullets.map((b, bIdx) => (
                    <li key={bIdx} className="leading-relaxed">
                      <RichText text={b} />
                    </li>
                  ))}
                </ul>
              )}

              {sec.table && (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        {sec.table.headers.map((h) => (
                          <th key={h} className="px-4 py-3 font-semibold text-slate-900 font-mono text-xs">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sec.table.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-50/70">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`px-4 py-3 ${cIdx === 0 ? "font-semibold text-slate-900" : "font-mono text-slate-700"}`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {sec.callout && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-1">
                  <div className="text-xs font-bold font-mono uppercase tracking-wider text-blue-800">
                    {sec.callout.title}
                  </div>
                  <p className="text-sm text-slate-800 leading-relaxed">
                    <RichText text={sec.callout.body} />
                  </p>
                </div>
              )}

              {sec.code && (
                <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
                  <div className="px-4 py-2 border-b border-slate-800 flex items-center gap-2 text-[11px] font-mono text-slate-400">
                    <Terminal className="h-3.5 w-3.5 text-sky-400" />
                    <span>{sec.code.label}</span>
                  </div>
                  <pre className="p-4 overflow-x-auto text-xs font-mono text-slate-200 leading-relaxed">
                    <code>{sec.code.snippet}</code>
                  </pre>
                </div>
              )}
            </section>
          ))}

          {/* Paired Calculator CTA */}
          <section className="p-6 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-bold text-slate-900 text-base">{post.pairedToolTitle}</h2>
              <p className="text-xs text-slate-600">{post.pairedToolSubtitle}</p>
              {post.secondaryLink && (
                <Link
                  href={post.secondaryLink.href}
                  className="inline-block pt-1 text-xs font-semibold text-blue-600 hover:underline"
                >
                  {post.secondaryLink.label}
                </Link>
              )}
            </div>
            <Link
              href={toolHref(post.pairedToolSlug)}
              className="px-4 py-2.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shrink-0 inline-flex items-center gap-1.5"
            >
              Open Calculator <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>

          {/* FAQs */}
          <section className="space-y-4 pt-4 border-t border-slate-200">
            <h2 className="text-xl font-bold text-slate-900">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {post.faqs.map((f) => (
                <div key={f.question} className="p-4 rounded-xl bg-white border border-slate-200">
                  <h3 className="font-semibold text-slate-900 text-sm mb-1.5">{f.question}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    <RichText text={f.answer} />
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* More Engineering Guides */}
          <section className="space-y-4 pt-6 border-t border-slate-200">
            <h2 className="text-lg font-bold text-slate-900">More Interactive FinOps Guides</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {otherPosts.map((other) => (
                <Link
                  key={other.slug}
                  href={blogHref(other.slug)}
                  className="p-4 rounded-xl bg-white border border-slate-200 hover:border-slate-400 transition-colors space-y-1.5"
                >
                  <div className="text-[11px] font-mono text-blue-600 font-semibold">{other.category}</div>
                  <div className="text-sm font-bold text-slate-900">{other.shortTitle}</div>
                  <p className="text-xs text-slate-600 line-clamp-2">{other.description}</p>
                </Link>
              ))}
            </div>
          </section>
        </article>
      </div>
    </div>
  );
}
