import type { Metadata, Viewport } from "next";
import { site } from "@/content/site";
import { profile } from "@/content/profile";
import { ThemeScript } from "./theme-script";
import { Header } from "@/components/features/header";
import { Effects } from "@/components/motion/effects";
import "@/styles/globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s — ${profile.name}` },
  description: site.description,
  openGraph: { title: site.title, description: site.description, url: site.url, type: "website" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#FCFAF6", width: "device-width", initialScale: 1 };

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  jobTitle: profile.title,
  email: `mailto:${profile.email}`,
  url: site.url,
  address: { "@type": "PostalAddress", addressLocality: "Chennai", addressCountry: "IN" },
  sameAs: profile.socials.map((s) => s.url),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeScript />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>
        <Header />
        {children}
        <Effects />
      </body>
    </html>
  );
}
