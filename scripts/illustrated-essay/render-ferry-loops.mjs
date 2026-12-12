import { renderWatercolourLoops } from "./render-watercolour-loops.mjs";

// Keep the banks in register as the two paths become a single crossing.
// The ink shifts most in the water, long shadows and patches of sunlight.
await renderWatercolourLoops("the-ferry-bell", {
  impressionsPerSecond: 4,
  protectedMarks: ["cover", "drawing", "queue", "council", "water", "cart"],
  motifs: {
    cover:   [[.79, .5, .15, .26], [.66, .72, .29, .16]],
    bend:    [[.52, .56, .12, .09], [.29, .75, .19, .08]],
    drawing: [[.81, .38, .14, .12], [.74, .69, .18, .1]],
    loaves:  [[.49, .54, .12, .11], [.18, .74, .17, .08]],
    queue:   [[.55, .2, .12, .18], [.25, .6, .2, .1]],
    council: [[.67, .62, .14, .15], [.45, .79, .26, .11]],
    timber:  [[.53, .78, .17, .12], [.46, .87, .22, .08]],
    bridge:  [[.52, .56, .12, .09], [.29, .75, .19, .08]],
    water:   [[.68, .47, .12, .22], [.54, .73, .22, .12]],
    cart:    [[.6, .39, .11, .13], [.33, .69, .16, .08]],
  },
});
