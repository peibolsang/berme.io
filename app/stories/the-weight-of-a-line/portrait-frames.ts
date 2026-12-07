// Left, top, width and height on the original 768 × 512 proofs. Every window
// is 11:8, so a change of scene can interpolate between the same two views
// used for the posters and the native film loops.
export const portraitFrames = {
  cover: [229, 0, 528, 384],
  notebook: [31, 0, 704, 512],
  measure: [63, 0, 616, 448],
  "low-water": [32, 0, 704, 512],
  "second-reader": [29, 9, 660, 480],
  november: [55, 39, 616, 448],
  memory: [30, 0, 704, 512],
  "next-crossing": [86, 46, 627, 456],
} as const;
