import { Playfair_Display } from "next/font/google";
import { IllustratedEssay } from "../../experiments/after-the-engineer-leaves/IllustratedEssay";
import { afterTheEngineerLeaves as story, illustratedStoryMetadata } from "../../../lib/illustrated-stories";

const display = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-essay-display",
});

export const metadata = illustratedStoryMetadata(story);

export default function StoryPage() {
  return <IllustratedEssay fontClass={display.variable} />;
}
