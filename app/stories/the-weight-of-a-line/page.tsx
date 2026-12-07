import type { Metadata } from "next";
import { Playfair_Display } from "next/font/google";
import { theWeightOfALine as story } from "@/lib/illustrated-stories";
import { RiverStory } from "./RiverStory";

const display = Playfair_Display({ subsets: ["latin"], variable: "--font-essay-display" });
const description =
  "A friend maps your childhood walks from your summer sketches. In November, your daughter follows the map alone and brings home a photograph of the river.";

export const metadata: Metadata = {
  title: story.title,
  description,
  alternates: { canonical: story.href },
  openGraph: {
    title: story.title,
    description,
    url: story.href,
    images: [
      { url: story.cover.src, width: story.cover.width, height: story.cover.height, alt: story.coverAlt },
    ],
  },
  twitter: { card: "summary_large_image", title: story.title, description, images: [story.cover.src] },
};

export default function StoryPage() {
  return <RiverStory titleFont={display.variable} article={story.originalArticle} />;
}
