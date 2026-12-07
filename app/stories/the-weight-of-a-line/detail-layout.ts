// Traced on a 768 × 512 proof. Each crop contains both the separated ink's
// alpha and the paint it uncovers. Keep a margin for the free edge to travel.
export const detailBoxes = {
  notebook: [365, 46, 325, 396],
  measure: [106, 52, 443, 335],
  "second-reader": [51, 42, 586, 237],
  november: [145, 268, 38, 35],
  memory: [191, 41, 414, 256],
  "next-crossing": [169, 229, 86, 69],
} as const;

export type DetailId = keyof typeof detailBoxes;
