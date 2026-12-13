import { GeistSerif } from "geist/font/serif/variable";
import { theOtherEndOfTheRoom as story, illustratedStoryMetadata } from "@/lib/illustrated-stories";
import { PianoStory } from "./PianoStory";

const description = "A woman writes a tune for her wife before her first piano lesson. An illustrated companion to Hacking the learning curve with coding agents.";

export const metadata = illustratedStoryMetadata(story, description);

export default function StoryPage() {
  return <PianoStory fontClass={GeistSerif.variable} article={story.originalArticle} />;
}
