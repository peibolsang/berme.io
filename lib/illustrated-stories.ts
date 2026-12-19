import type { Metadata } from "next";
import { originalArticle, plates } from "../app/stories/after-the-engineer-leaves/essay";
import doorway from "../app/stories/after-the-engineer-leaves/cover.webp";
import { scenes } from "../app/stories/the-weight-of-a-line/scenes";
import { coverScene as solarCover, solarDisc, scenes as solarScenes } from "../app/stories/a-spot-on-the-sun/scenes";
import { pianoCover, scenes as pianoScenes } from "../app/stories/the-other-end-of-the-room/scenes";
import { ferryCover, scenes as ferryScenes } from "../app/stories/the-ferry-bell/scenes";
import { scenes as brigadeScenes } from "../app/stories/the-bucket-brigade/scenes";

const cover = plates[0];
export const afterTheEngineerLeaves = {
  scenes: plates,
  href: "/stories/after-the-engineer-leaves",
  title: cover.text,
  subtitle: cover.body,
  cover: doorway,
  coverAlt: cover.alt,
  originalArticle,
};

export const theWeightOfALine = {
  scenes: scenes,
  href: "/stories/the-weight-of-a-line",
  title: scenes[0].text,
  subtitle: scenes[0].body!,
  cover: scenes[0].image,
  coverAlt: scenes[0].alt,
  originalArticle: "/2026/09/10/the-discipline-behind-good-agents",
};

export const aSpotOnTheSun = {
  scenes: solarScenes,
  href: "/stories/a-spot-on-the-sun",
  title: solarCover.text,
  subtitle: "On standing on the shoulders of giants",
  cover: solarDisc.image,
  coverAlt: solarDisc.alt,
  originalArticle: "/2026/08/07/own-the-deterministic-core",
};

export const theOtherEndOfTheRoom = {
  scenes: pianoScenes,
  href: "/stories/the-other-end-of-the-room",
  title: pianoCover.text,
  subtitle: "On writing a first piece before a first piano lesson",
  cover: pianoCover.image,
  coverAlt: pianoCover.alt,
  originalArticle: "/2026/04/16/hacking-the-learning-curve-with-coding-agents",
};

export const theFerryBell = {
  scenes: ferryScenes,
  href: "/stories/the-ferry-bell",
  title: ferryCover.text,
  subtitle: "On making yourself unnecessary",
  cover: ferryCover.image,
  fullBleed: true,
  coverAlt: ferryCover.alt,
  originalArticle: "/2026/01/18/the-infinite-product-manager-principles-for-the-long-game",
};

export const theBucketBrigade = {
  scenes: brigadeScenes,
  href: "/stories/the-bucket-brigade",
  title: brigadeScenes[0].text,
  subtitle: "On how fixing one bottleneck reveals the next",
  cover: brigadeScenes[0].image,
  coverAlt: brigadeScenes[0].alt,
  originalArticle: "/2026/01/05/the-holiday-when-software-engineering-changed-forever",
};

export const illustratedStories = [theBucketBrigade, theFerryBell, theOtherEndOfTheRoom, aSpotOnTheSun, theWeightOfALine, afterTheEngineerLeaves];

export function illustratedStoryMetadata(
  story: (typeof illustratedStories)[number],
  description = story.subtitle,
): Metadata {
  // The JPEG includes the title set over the artwork on the /stories card.
  const image = { url: `${story.href}/share-cover.jpg`, alt: `${story.title}. ${story.coverAlt}` };
  return {
    title: story.title,
    description,
    alternates: { canonical: story.href },
    openGraph: {
      title: story.title,
      description,
      url: story.href,
      images: [{ ...image, type: "image/jpeg", width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title: story.title, description, images: [image] },
  };
}
