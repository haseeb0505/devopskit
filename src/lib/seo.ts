import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

export function generatePageMetadata(
  title: string,
  description: string,
  path: string,
  type: "website" | "article" = "website"
): Metadata {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${siteConfig.url}${normalizedPath}`;
  const fullTitle = `${title} | ${siteConfig.shortName}`;

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: fullTitle,
      description,
      url,
      type,
      siteName: siteConfig.shortName,
      images: [
        {
          url: `${siteConfig.url}/og-default.jpg`,
          width: 1200,
          height: 675,
          alt: `${title} — ${siteConfig.shortName}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [`${siteConfig.url}/og-default.jpg`],
    },
  };
}

export function generateToolMetadata(
  title: string,
  description: string,
  slug: string
): Metadata {
  return generatePageMetadata(title, description, `/tools/${slug}`, "website");
}

export function generateStructuredData(
  name: string,
  description: string,
  slug: string,
  faqs: { question: string; answer: string }[],
  options?: { includeDataset?: boolean }
) {
  const url = `${siteConfig.url}/tools/${slug}`;
  const includeDataset = options?.includeDataset ?? true;

  const graph: Record<string, unknown>[] = [
    {
      "@type": "WebApplication",
      "@id": `${url}#webapp`,
      name,
      description,
      url,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "All",
      browserRequirements: "Requires JavaScript. Runs 100% locally in-browser.",
      isAccessibleForFree: true,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      publisher: {
        "@type": "Organization",
        "@id": `${siteConfig.url}#organization`,
        name: siteConfig.shortName,
        url: siteConfig.url,
        logo: `${siteConfig.url}/favicon.ico`,
      },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
        { "@type": "ListItem", position: 2, name: "Calculators", item: `${siteConfig.url}/#catalog` },
        { "@type": "ListItem", position: 3, name, item: url },
      ],
    },
  ];

  if (includeDataset) {
    graph.push({
      "@type": "Dataset",
      "@id": `${siteConfig.url}/data/pricing.json#dataset`,
      name: "DevOpsKit Cloud & LLM API Pricing Dataset",
      description:
        "Authoritative, continuously verified pricing data tables for LLM APIs, serverless compute, and cloud storage.",
      url: `${siteConfig.url}/data/pricing.json`,
      isAccessibleForFree: true,
      license: "https://creativecommons.org/licenses/by/4.0/",
    });
  }

  if (faqs.length > 0) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    });
  }

  const graphSchema = {
    "@context": "https://schema.org",
    "@graph": graph,
  };

  return {
    __html: JSON.stringify(graphSchema),
  };
}
