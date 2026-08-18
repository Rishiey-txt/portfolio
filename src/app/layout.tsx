import type { Metadata, Viewport } from "next";
import { ThemeScript } from "./theme-script";
import { profile } from "@/content/profile";
import "@/styles/globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://maharishi.is-a.dev"),
  title: { default: `${profile.name} · ${profile.title}`, template: `%s · ${profile.name}` },
  description: profile.summary,
  openGraph: {
    title: `${profile.name} · ${profile.title}`,
    description: profile.summary,
    url: "https://maharishi.is-a.dev",
    siteName: profile.name,
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#12161c" },
    { media: "(prefers-color-scheme: light)", color: "#fbfcfd" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
