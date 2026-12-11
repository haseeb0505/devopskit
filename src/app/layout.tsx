import type { Metadata } from "next";
import "./globals.css";
import { siteConfig } from "@/config/site";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import AdSenseScript from "@/components/layout/AdSenseScript";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.shortName}`,
  },
  description: siteConfig.description,
  keywords: [
    "cloud cost calculator",
    "llm api pricing calculator",
    "prompt caching savings",
    "rag embedding cost",
    "cloud run vs lambda",
    "aws lambda pricing calculator",
    "egress cost calculator",
    "kubernetes bin packing",
    "devops tools",
    "cloud finops",
  ],
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "32x32" },
    ],
    apple: [{ url: "/icon.svg" }],
  },
  authors: [{ name: "DevOpsKit Team", url: siteConfig.url }],
  creator: "DevOpsKit",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteConfig.url,
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.shortName,
    images: [
      {
        url: `${siteConfig.url}/og-default.jpg`,
        width: 1200,
        height: 675,
        alt: "DevOpsKit — Interactive 3D/2D Cloud FinOps & LLM Cost Simulators",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
    images: [`${siteConfig.url}/og-default.jpg`],
  },
  robots: {
    index: true,
    follow: true,
  },
  other: {
    "msvalidate.01": "E43CA4E96C27432D897EC95869163F8F",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="alternate" type="text/plain" href="/llms.txt" title="LLMs.txt — AI-readable site index" />
        <link rel="alternate" type="text/plain" href="/llms-full.txt" title="LLMs-full.txt — Full AI tool specifications" />
        <link rel="ard" href="/.well-known/ard.json" />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased selection:bg-blue-600 selection:text-white"
      >
        <AdSenseScript />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-slate-900 focus:text-white focus:text-sm focus:font-semibold focus:shadow-lg"
        >
          Skip to main content
        </a>
        <Navbar />
        <main id="main-content" className="flex-1">{children}</main>
        <Footer />
        {siteConfig.cloudflareAnalyticsToken && (
          <script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: siteConfig.cloudflareAnalyticsToken })}
          />
        )}
      </body>
    </html>
  );
}
