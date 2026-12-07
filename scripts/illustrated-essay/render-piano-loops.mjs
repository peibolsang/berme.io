// Each pair gives the centre and radii of the moving detail on the wide and tall paintings.
import { renderWatercolourLoops } from "./render-watercolour-loops.mjs";

await renderWatercolourLoops("the-other-end-of-the-room", {
  impressionsPerSecond: 6,
  drift: 1.65,
  motifs: {
    cover:              [[.74, .51, .38, .45], [.53, .71, .35, .29]],
    "nine-seconds":     [[.69, .50, .31, .40], [.52, .68, .34, .23]],
    breakfast:          [[.69, .42, .24, .33], [.50, .66, .32, .20]],
    "row-g":            [[.70, .41, .32, .22], [.52, .67, .42, .18]],
    "the-first-lesson": [[.76, .52, .36, .20], [.52, .70, .42, .15]],
    "another-hall":     [[.78, .57, .25, .32], [.62, .72, .35, .22]],
  },
});
