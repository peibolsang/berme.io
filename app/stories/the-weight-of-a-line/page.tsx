import { Playfair_Display } from "next/font/google";
import { theWeightOfALine as story, illustratedStoryMetadata } from "@/lib/illustrated-stories";
import { RiverStory } from "./RiverStory";

const display = Playfair_Display({ subsets: ["latin"], variable: "--font-essay-display" });
const description =
  "A friend maps your childhood walks from your summer sketches. In November, your daughter follows the map alone and brings home a photograph of the river.";

export const metadata = illustratedStoryMetadata(story, description);

export default function StoryPage() {
  return <RiverStory titleFont={display.variable} article={story.originalArticle} />;
}
