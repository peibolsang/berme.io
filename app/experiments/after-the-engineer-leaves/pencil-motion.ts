import { between, type Shot } from "./gestures";
import { pencilPrints, onPaper, type PaperPlane } from "./pencil-stroke";
import type { Rect } from "./choreography";

export const pencilTravel = (t: number) => between(t, 0.33, 0.79);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// All pigment lives in the same page coordinates as the hatching. First the sheet
// turns from the easel's perspective to the desk's, then the remaining bends straighten.
export function pencilStroke(a: Shot, ra: Rect, rb: Rect, t: number) {
  const print = pencilPrints[Number(a.portrait)];
  const project = (point: readonly [number, number]) =>
    [
      (((point[0] / a.width - rb[0]) / rb[2]) * ra[2] + ra[0]) * a.width,
      (((point[1] / a.height - rb[1]) / rb[3]) * ra[3] + ra[1]) * a.height,
    ] as const;
  const desk: PaperPlane = [
    project(print.desk[0]),
    project(print.desk[1]),
    project(print.desk[2]),
    project(print.desk[3]),
  ];
  const interpolate = (from: PaperPlane, to: PaperPlane, t: number): PaperPlane => {
    const corner = (i: number) => [mix(from[i][0], to[i][0], t), mix(from[i][1], to[i][1], t)] as const;
    return [corner(0), corner(1), corner(2), corner(3)];
  };
  const position = pencilTravel(t);
  const corners = interpolate(print.easel, desk, position);
  // Lower the top of the easel sheet before the plan crosses the reader's sleeve.
  // Its near edge follows the desk while both the graphite and the stock turn on it.
  const tilt = between(t, 0.3, 0.61);
  const tipped = (top: 0 | 1, foot: 2 | 3) => {
    const axis = (k: 0 | 1) =>
      corners[foot][k] + mix(print.easel[top][k] - print.easel[foot][k], desk[top][k] - desk[foot][k], tilt);
    return [axis(0), axis(1)] as const;
  };
  const live: PaperPlane = [tipped(0, 3), tipped(1, 2), corners[2], corners[3]];
  const drawing = between(t, 0.39, 0.78);
  const mark = print.chairUV.flatMap(([u, v], i) => {
    const dest = print.planUV[i];
    const xy = onPaper(live, mix(u, dest[0], drawing), mix(v, dest[1], drawing));
    return [...xy, print.station[i]];
  });
  const laid = between(t, 0.025, 0.27);
  const contact = Math.min(0.38, laid / print.station[1]) * (1 - between(t, 0.12, 0.205));
  const hand = [0, 1].map((k) => (print.chair[1][k] - print.chair[0][k]) * contact);
  return {
    mark,
    source: print.easel.flat(),
    destination: desk.flat(),
    surface: live.flat(),
    hand,
    laid,
  };
}
