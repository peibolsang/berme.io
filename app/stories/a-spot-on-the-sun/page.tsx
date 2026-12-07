import type { Metadata } from "next";
import { Playfair_Display } from "next/font/google";
import { aSpotOnTheSun as story } from "@/lib/illustrated-stories";
import { SolarStory } from "./SolarStory";

const display = Playfair_Display({ subsets: ["latin"], variable: "--font-essay-display" });
const description = "Paris, 1631. A planet crosses a sheet of paper. An illustrated story about what Pierre Gassendi owed two men who never saw the crossing.";

export const metadata: Metadata = {
  title: story.title,
  description,
  alternates: { canonical: story.href },
  openGraph: {
    title: story.title,
    description,
    url: story.href,
    images: [{ url: story.cover.src, width: story.cover.width, height: story.cover.height, alt: story.coverAlt }],
  },
  twitter: { card: "summary_large_image", title: story.title, description, images: [story.cover.src] },
};

export default function StoryPage() {
  return <SolarStory fontClass={display.variable} article={story.originalArticle} />;
}
