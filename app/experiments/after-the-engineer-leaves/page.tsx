import type { Metadata } from "next";
import { Playfair_Display } from "next/font/google";
import { IllustratedEssay } from "./IllustratedEssay";
import { originalArticle, plates } from "./essay";

const display = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-essay-display",
});

export const metadata: Metadata = {
  title: plates[0].text,
  description: plates[0].body,
  alternates: { canonical: originalArticle },
  robots: { index: false, follow: true },
};

export default function IllustratedEditionPage() {
  return <IllustratedEssay fontClass={display.variable} />;
}
