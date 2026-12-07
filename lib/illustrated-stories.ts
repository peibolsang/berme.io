import { plates } from "../app/experiments/after-the-engineer-leaves/essay";
import doorway from "../app/stories/after-the-engineer-leaves/cover.webp";

const cover = plates[0];
export const afterTheEngineerLeaves = {
  href: "/stories/after-the-engineer-leaves",
  title: cover.text,
  subtitle: cover.body,
  cover: doorway,
  coverAlt: cover.alt,
};

export const illustratedStories = [afterTheEngineerLeaves];
