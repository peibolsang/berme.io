import type { Metadata } from "next";
import { Playfair_Display } from "next/font/google";
import { IllustratedEssay } from "../../experiments/after-the-engineer-leaves/IllustratedEssay";
import { afterTheEngineerLeaves as story } from "../../../lib/illustrated-stories";

const display = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-essay-display",
});

export const metadata: Metadata = {
  title: story.title,
  description: story.subtitle,
  alternates: { canonical: story.href },
  openGraph: {
    title: story.title,
    description: story.subtitle,
    url: story.href,
    images: [{ url: story.cover.src, width: story.cover.width, height: story.cover.height, alt: story.coverAlt }],
  },
  twitter: { card: "summary_large_image", title: story.title, description: story.subtitle, images: [story.cover.src] },
};

export default function StoryPage() {
  return <IllustratedEssay fontClass={display.variable} />;
}
