import { originalArticle, plates } from "../app/experiments/after-the-engineer-leaves/essay";
import doorway from "../app/stories/after-the-engineer-leaves/cover.webp";
import { scenes } from "../app/stories/the-weight-of-a-line/scenes";
import { coverScene as solarCover, solarDisc } from "../app/stories/a-spot-on-the-sun/scenes";
import { pianoCover } from "../app/stories/the-other-end-of-the-room/scenes";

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

export const aSpotOnTheSun = {
  href: "/stories/a-spot-on-the-sun",
  title: solarCover.text,
  subtitle: solarCover.body,
  cover: solarDisc.image,
  coverAlt: solarDisc.alt,
  originalArticle: "/2026/08/07/own-the-deterministic-core",
};

export const theOtherEndOfTheRoom = {
  href: "/stories/the-other-end-of-the-room",
  title: pianoCover.text,
  subtitle: "On writing a first piece before a first piano lesson",
  cover: pianoCover.image,
  coverAlt: pianoCover.alt,
  originalArticle: "/2026/04/16/hacking-the-learning-curve-with-coding-agents",
};

export const illustratedStories = [theOtherEndOfTheRoom, aSpotOnTheSun, theWeightOfALine, afterTheEngineerLeaves];
