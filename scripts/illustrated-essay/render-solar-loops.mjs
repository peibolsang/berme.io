// Run with Node and ffmpeg on PATH. Optional arguments select plate names.
import { renderWatercolourLoops } from "./render-watercolour-loops.mjs";

// Each pair gives the centre and radii of a detail in the wide and tall plates.
const motifs = {
  cover:      [[.73, .49, .60, .85], [.50, .72, .68, .42]],
  projection: [[.66, .68, .22, .26], [.51, .74, .32, .23]],
  notice:     [[.73, .54, .28, .36], [.54, .74, .40, .25]],
  tables:     [[.77, .45, .26, .38], [.52, .76, .40, .22]],
  nights:     [[.73, .51, .26, .46], [.52, .70, .39, .31]],
  return:     [[.456, .613, .50, .81], [.275, .709, .53, .47]],
  ellipse:    [[.73, .50, .29, .41], [.5, .76, .4, .25]],
  distance:   [[.76, .56, .28, .40], [.5, .76, .4, .25]],
};

await renderWatercolourLoops("a-spot-on-the-sun", {
  motifs,
  impressionsPerSecond: 4,
  protectedMarks: ["cover", "return"],
});
