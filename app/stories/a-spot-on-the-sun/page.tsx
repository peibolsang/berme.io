import { Playfair_Display } from "next/font/google";
import { aSpotOnTheSun as story, illustratedStoryMetadata } from "@/lib/illustrated-stories";
import { SolarStory } from "./SolarStory";

const display = Playfair_Display({ subsets: ["latin"], variable: "--font-essay-display" });
const description = "Paris, 1631. A planet crosses a sheet of paper. An illustrated story about what Pierre Gassendi owed two men who never saw the crossing.";

export const metadata = illustratedStoryMetadata(story, description);

export default function StoryPage() {
  return <SolarStory fontClass={display.variable} article={story.originalArticle} />;
}
