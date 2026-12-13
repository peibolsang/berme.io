import { GeistSerif } from "geist/font/serif/variable";
import { IllustratedEssay } from "./IllustratedEssay";
import { afterTheEngineerLeaves as story, illustratedStoryMetadata } from "../../../lib/illustrated-stories";

export const metadata = illustratedStoryMetadata(story);

export default function StoryPage() {
  return <IllustratedEssay fontClass={GeistSerif.variable} />;
}
