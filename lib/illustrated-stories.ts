import { originalArticle, plates } from "../app/experiments/after-the-engineer-leaves/essay";
import doorway from "../app/stories/after-the-engineer-leaves/cover.webp";
import { scenes } from "../app/stories/the-weight-of-a-line/scenes";

const cover = plates[0];
export const afterTheEngineerLeaves = {
  href: "/stories/after-the-engineer-leaves",
  title: cover.text,
  subtitle: cover.body,
  cover: doorway,
  coverAlt: cover.alt,
  originalArticle,
};

export const theWeightOfALine = {
  href: "/stories/the-weight-of-a-line",
  title: scenes[0].text,
  subtitle: scenes[0].body!,
  cover: scenes[0].image,
  coverAlt: scenes[0].alt,
  originalArticle: "/2026/09/10/the-discipline-behind-good-agents",
};

export const illustratedStories = [theWeightOfALine, afterTheEngineerLeaves];
