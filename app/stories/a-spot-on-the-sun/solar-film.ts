import { createMatchedPrintFilm } from "@/components/illustrated-story/matchedPrintFilm";
import { scenes } from "./scenes";
import { matches } from "./registration";

// The folded notice extends beyond the edges of its paper.
export const solarFilm = createMatchedPrintFilm(scenes, matches, { bleed: 120 });
