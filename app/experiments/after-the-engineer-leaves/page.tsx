import type { Metadata } from "next";
import { afterTheEngineerLeaves as story } from "../../../lib/illustrated-stories";

export const metadata: Metadata = {
  title: story.title,
  description: story.subtitle,
  alternates: { canonical: story.href },
  robots: { index: false, follow: true },
};

export { default } from "../../stories/after-the-engineer-leaves/page";
