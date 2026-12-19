import { GeistSerif } from "geist/font/serif/variable";
import { illustratedStoryMetadata, theBucketBrigade as story } from "@/lib/illustrated-stories";
import { BucketBrigadeStory } from "./BucketBrigadeStory";

export const metadata = illustratedStoryMetadata(story, story.scenes[0].body);

export default function StoryPage() {
  return <BucketBrigadeStory fontClass={GeistSerif.variable} article={story.originalArticle} />;
}
