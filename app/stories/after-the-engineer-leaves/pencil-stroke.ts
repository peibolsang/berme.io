import type { Point } from "./direction";

// Corresponding bends, measured on the two prints. Follow the chair seat into its tubular
// runner, then read the same bends as the perimeter of the plan under the second pencil.
type Tracing = readonly (readonly [number, number, number, number])[];
const wide: Tracing = [
  [740.4, 187.65, 649.0, 230.0],
  [747.35, 185.85, 654.0, 230.2],
  [757.6, 187.1, 668.0, 230.45],
  [766.7, 188.45, 681.4, 230.75],
  [766.2, 189.45, 681.7, 230.95],
  [756.5, 193.5, 671.9, 234.25],
  [747.7, 197.05, 662.3, 237.9],
  [746.1, 198.4, 661.15, 238.05],
  [741.2, 210.7, 632.0, 237.5],
  [737.5, 221.0, 605.2, 237.1],
  [737.55, 222.55, 604.0, 236.85],
  [738.65, 223.7, 604.7, 236.35],
  [740.55, 223.85, 607.8, 235.15],
  [751.55, 222.3, 614.65, 232.7],
  [761.2, 220.95, 617.7, 233.45],
  [763.0, 220.25, 621.2, 233.45],
  [763.45, 219.25, 624.0, 233.65],
  [762.4, 218.45, 625.7, 233.9],
  [758.75, 217.55, 626.6, 234.5],
  [754.25, 216.75, 627.35, 235.45],
];
const tall: Tracing = [
  [385.55, 500.35, 329.0, 234.85],
  [391.85, 498.95, 336.0, 235.05],
  [402.25, 500.2, 349.5, 235.35],
  [412.35, 501.4, 363.4, 235.55],
  [411.75, 502.5, 363.65, 235.8],
  [401.65, 506.45, 354.6, 238.75],
  [392.65, 510.05, 345.45, 242.0],
  [391.45, 511.45, 344.15, 242.35],
  [386.7, 523.4, 322.1, 241.95],
  [382.55, 534.15, 297.05, 241.5],
  [382.65, 535.55, 295.6, 241.35],
  [383.8, 536.65, 296.5, 240.55],
  [385.45, 536.85, 298.65, 239.65],
  [396.15, 535.35, 304.0, 237.5],
  [405.55, 533.9, 306.6, 238.4],
  [407.0, 533.05, 309.1, 238.55],
  [407.25, 531.95, 311.6, 238.4],
  [406.2, 531.0, 313.4, 238.25],
  [402.4, 530.25, 314.45, 238.75],
  [398.15, 529.5, 315.25, 239.6],
];

export type PaperPlane = readonly [Point, Point, Point, Point];

// Corners run clockwise from the top left. The top right of the easel sheet is outside
// the print. Keep that corner in the registration so its perspective stays correct.
const wideEasel: PaperPlane = [
  [731.1, 152.2],
  [810.6, 140.5],
  [768.6, 237],
  [679.2, 237],
];
const widePlan: PaperPlane = [
  [610.5, 225.3],
  [709, 227.0],
  [678.5, 245],
  [571.5, 240.7],
];
const tallEasel: PaperPlane = [
  [377.7, 464.5],
  [454.4, 453.5],
  [411.1, 549.1],
  [325.0, 549.8],
];
const tallPlan: PaperPlane = [
  [297.5, 230.3],
  [393, 232.2],
  [362, 250.0],
  [258.0, 245.5],
];

export function onPaper(corners: PaperPlane, u: number, v: number): Point {
  const [a, b, c, d] = corners;
  return [
    (1 - v) * ((1 - u) * a[0] + u * b[0]) + v * ((1 - u) * d[0] + u * c[0]),
    (1 - v) * ((1 - u) * a[1] + u * b[1]) + v * ((1 - u) * d[1] + u * c[1]),
  ];
}
export function paperCoordinates(sheet: PaperPlane, point: Point): Point {
  const [a, b, c, d] = sheet;
  let u = 0.5,
    v = 0.5;
  for (let i = 0; i < 5; i++) {
    const [x, y] = onPaper(sheet, u, v);
    const ux = (1 - v) * (b[0] - a[0]) + v * (c[0] - d[0]),
      uy = (1 - v) * (b[1] - a[1]) + v * (c[1] - d[1]);
    const vx = (1 - u) * (d[0] - a[0]) + u * (c[0] - b[0]),
      vy = (1 - u) * (d[1] - a[1]) + u * (c[1] - b[1]);
    const det = ux * vy - uy * vx;
    u += ((point[0] - x) * vy - (point[1] - y) * vx) / det;
    v += (ux * (point[1] - y) - uy * (point[0] - x)) / det;
  }
  return [u, v];
}
function register(rows: Tracing, easel: PaperPlane, desk: PaperPlane) {
  const chair: Point[] = rows.map(([x, y]) => [x, y]);
  const plan: Point[] = rows.map(([, , x, y]) => [x, y]);
  let length = 0;
  const station = chair
    .map(([x, y], i) => {
      if (i) length += Math.hypot(x - chair[i - 1][0], y - chair[i - 1][1]);
      return length;
    })
    .map((n) => n / length);
  return {
    chair,
    plan,
    station,
    easel,
    desk,
    chairUV: chair.map((p) => paperCoordinates(easel, p)),
    planUV: plan.map((p) => paperCoordinates(desk, p)),
  };
}
export const pencilPrints = [
  register(wide, wideEasel, widePlan),
  register(tall, tallEasel, tallPlan),
] as const;
export const pencilStations = wide.length;
