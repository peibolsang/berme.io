import { GeistSerif } from "geist/font/serif/variable";
import { aSpotOnTheSun as story, illustratedStoryMetadata } from "@/lib/illustrated-stories";
import { SolarStory } from "./SolarStory";

const description = "Paris, 1631. A planet crosses a sheet of paper. An illustrated story about what Pierre Gassendi owed two men who never saw the crossing.";

export const metadata = illustratedStoryMetadata(story, description);

export default function StoryPage() {
  return <SolarStory fontClass={GeistSerif.variable} article={story.originalArticle} />;
}
