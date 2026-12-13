import { GeistSerif } from "geist/font/serif/variable";
import { theWeightOfALine as story, illustratedStoryMetadata } from "@/lib/illustrated-stories";
import { RiverStory } from "./RiverStory";

const description =
  "A friend maps your childhood walks from your summer sketches. In November, your daughter follows the map alone and brings home a photograph of the river.";

export const metadata = illustratedStoryMetadata(story, description);

export default function StoryPage() {
  return <RiverStory titleFont={GeistSerif.variable} article={story.originalArticle} />;
}
