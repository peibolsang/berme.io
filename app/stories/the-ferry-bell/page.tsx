import { GeistSerif } from "geist/font/serif/variable";
import { illustratedStoryMetadata, theFerryBell as story } from "@/lib/illustrated-stories";
import { FerryStory } from "./FerryStory";

export const metadata = illustratedStoryMetadata(
  story,
  "Tomás has a footbridge in mind, but it’ll take months to build and Rosa’s first loaves come out of the oven at six.",
);

export default function StoryPage() {
  return <FerryStory fontClass={GeistSerif.variable} article={story.originalArticle} />;
}
