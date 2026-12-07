import type { Metadata } from "next";
import { Playfair_Display } from "next/font/google";
import { theOtherEndOfTheRoom as story } from "@/lib/illustrated-stories";
import { PianoStory } from "./PianoStory";

const display = Playfair_Display({ subsets: ["latin"], variable: "--font-essay-display" });
const description = "A woman writes a tune for her wife before her first piano lesson. An illustrated companion to Hacking the learning curve with coding agents.";

export const metadata: Metadata = {
  title: story.title,
  description,
  alternates: { canonical: story.href },
  openGraph: {
    title: story.title, description, url: story.href,
    images: [{ url: story.cover.src, width: story.cover.width, height: story.cover.height, alt: story.coverAlt }],
  },
  twitter: { card: "summary_large_image", title: story.title, description, images: [story.cover.src] },
};

export default function StoryPage() {
  return <PianoStory fontClass={display.variable} article={story.originalArticle} />;
}
