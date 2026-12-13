import { searchDiscovery } from "../lib/agent-discovery";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import "./studio-sun-navigation.css";
import { ThemeToggle } from "../components/ThemeToggle";
import { WebMcpProvider } from "../components/WebMcpProvider";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined) ??
  "http://localhost:3000";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const description =
  "Writing and videos by Pablo Bermejo on technological change in software and what it means for the people doing the work.";

export const metadata: Metadata = {
  other: Object.fromEntries(
    Object.entries(searchDiscovery).map(([key, value]) => [`agent:${key}`, value]),
  ),
  metadataBase: new URL(siteUrl),
  title: {
    default: "Pablo Bermejo",
    template: "%s | Pablo Bermejo",
  },
  description,
  applicationName: "Pablo Bermejo",
  authors: [{ name: "Pablo Bermejo", url: siteUrl }],
  creator: "Pablo Bermejo",
  publisher: "Pablo Bermejo",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": "/feed.xml",
    },
  },
  openGraph: {
    type: "website",
    url: "/",
    title: "Pablo Bermejo",
    description,
    siteName: "Pablo Bermejo",
    images: [
      {
        url: "/og-image.png",
        width: 638,
        height: 304,
        alt: "Pablo Bermejo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pablo Bermejo",
    description,
    images: ["/og-image.png"],
  },
  icons: {
    icon: [
      {
        url: "/favicon-light.png",
        sizes: "64x64",
        type: "image/png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/favicon-dark.png",
        sizes: "64x64",
        type: "image/png",
        media: "(prefers-color-scheme: dark)",
      },
    ],
    apple: "/apple-touch-icon.svg",
    shortcut: "/favicon-light.png",
  },
  manifest: "/site.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <WebMcpProvider />
        <ThemeToggle />
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
