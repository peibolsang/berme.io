// Regenerate with node --import tsx scripts/illustrated-essay/pencil-stroke.ts
import sharp from "sharp";
import { join } from "node:path";
import { signedContour, workingPair } from "./working-pair";
import {
  onPaper,
  paperCoordinates,
  pencilPrints,
  type PaperPlane,
} from "../../app/experiments/after-the-engineer-leaves/pencil-stroke";
import type { Point } from "../../app/experiments/after-the-engineer-leaves/direction";

const root = join(process.cwd(), "public/illustrations/after-the-engineer-leaves");
const clamp = (n: number) => Math.min(1, Math.max(0, n));

// A loose tracing excludes the hand, pencil and board. Optical density inside it comes
// from the original native pixels, including the weave of the seat and the double runner.
const chairMask: Point[] = [
  [-1, 0],
  [6, -3],
  [17.6, -28],
  [43.9, -34],
  [46, -32],
  [30.1, 2.4],
  [9.1, 11.8],
  [-1.6, 32.7],
  [0.1, 34.2],
  [16.4, 32.8],
  [10.9, 30.1],
  [12.2, 27.2],
  [25.4, 29.3],
  [26.2, 33.2],
  [22.5, 35.6],
  [-20.8, 41.9],
  [-26.3, 40.5],
  [-26.9, 35.4],
  [-14, 3.8],
  [-11.3, 5.5],
  [-12.7, 8.0],
  [-8.3, 6.6],
  [-6.0, 2.4],
];
function insidePolygon(x: number, y: number, points: Point[]) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i],
      [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function distanceToLine(x: number, y: number, points: Point[]) {
  let nearest = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1],
      dx = points[i][0] - ax,
      dy = points[i][1] - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
    nearest = Math.min(nearest, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return nearest;
}
async function pixels(name: string, W: number, H: number) {
  const { data, info } = await sharp(join(root, name + ".webp"))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return (x: number, y: number) => {
    const px = Math.max(0, Math.min(info.width - 1.001, (x * info.width) / W - 0.5));
    const py = Math.max(0, Math.min(info.height - 1.001, (y * info.height) / H - 0.5));
    const col = Math.floor(px),
      row = Math.floor(py),
      u = px - col,
      v = py - row;
    const i = 3 * (row * info.width + col),
      j = i + 3 * info.width;
    return [0, 1, 2].map(
      (c) =>
        (1 - v) * ((1 - u) * data[i + c] + u * data[i + 3 + c]) +
        v * ((1 - u) * data[j + c] + u * data[j + 3 + c]),
    );
  };
}
async function separate(portrait: boolean, source: boolean, fibre: Awaited<ReturnType<typeof pixels>>) {
  const proof = pencilPrints[Number(portrait)],
    W = portrait ? 450 : 800,
    H = portrait ? 800 : 450;
  const name = (source ? "satchel" : "carry-on") + (portrait ? "-portrait" : "");
  const sample = await pixels(name, W, H);
  const corners = source ? proof.easel : proof.desk,
    line = source ? proof.chair : proof.plan;
  const [nx, ny] = line[0],
    w = 256,
    h = source ? 256 : 64;
  const seat: PaperPlane = portrait
    ? [
        [391.85, 498.95],
        [412.35, 501.4],
        [392.5, 511.25],
        [372.6, 508.95],
      ]
    : [
        [747.35, 185.85],
        [766.9, 188.45],
        [746.7, 198.0],
        [727.2, 196.3],
      ];
  const data = Buffer.alloc(w * h * 3);
  for (let row = 0; row < h; row++)
    for (let col = 0; col < w; col++) {
      const u = (col + 0.5) / w,
        v = (row + 0.5) / h,
        [x, y] = onPaper(corners, u, v);
      const [r, g, b] = sample(x, y),
        lum = 0.28 * r + 0.55 * g + 0.17 * b;
      const sourceMask = insidePolygon(x - nx, y - ny, chairMask);
      // The pen, fingers and the worktop are exposed from their respective stationary prints.
      const stock = source
        ? Number(sourceMask)
        : clamp((g - 135) / 37) * clamp((78 - (r - g)) / 35) * clamp((b - 92) / 30);
      const ink = source ? clamp((216 - lum) / 162) : clamp((222 - lum) / 102);
      let coverage = stock * ink;
      // The original pencil obscures a few millimetres of the front seat corner.
      // Continue its hatching from a neighbouring part of the same seat; the hand
      // remains solely in the stationary colour print.
      if (source && x < nx + 2.5 && y > ny - 2.2 && y < ny + 20) {
        const [across, depth] = paperCoordinates(seat, [x, y]);
        if (depth < 1.22 && across < 0.43) {
          const [sx, sy] = onPaper(seat, across + 0.48, depth);
          const [sr, sg, sb] = sample(sx, sy);
          const hatch = clamp((216 - 0.28 * sr - 0.55 * sg - 0.17 * sb) / 162);
          const edge = clamp(1 - Math.abs(across) * 24) * clamp((1.028 - depth) * 32) * 0.67;
          const repaired = clamp((across + 0.034) * 33) * clamp((depth + 0.045) * 30) * Math.max(hatch, edge);
          const retouch = clamp((0.43 - across) / 0.14);
          coverage += (repaired - coverage) * retouch;
        }
        if (depth > 0.97 && x < nx - 8.5) {
          const xLeg = seat[3][0] - 0.395 * (y - seat[3][1]);
          const tube = clamp((2.1 - Math.abs(x - xLeg)) / 0.62);
          const [sr, sg, sb] = sample(x - 2.37, y + 6);
          const leg = tube * clamp((216 - 0.28 * sr - 0.55 * sg - 0.17 * sb) / 162);
          if (depth > 1.12) coverage = leg;
          else coverage = Math.max(coverage, leg * clamp((depth - 0.97) / 0.06));
        }
      }
      const d = distanceToLine(x, y, line),
        secondary = clamp((d - (source ? 1.65 : 1.05)) / (source ? 1.25 : 0.85));
      const i = (row * w + col) * 3;
      data[i] = Math.round(255 * coverage * secondary);
      data[i + 1] = Math.round(255 * coverage);
      // A native, unprinted area of the essay's invoice supplies stationary, continuous paper grain.
      const grain = source ? fibre(50 + 128 * u, 220 + 128 * v)[1] : 186;
      data[i + 2] = Math.round(Math.max(0, Math.min(255, 128 + (grain - 186) * 2.1)));
    }
  // Keep the high-frequency paper channels at their measured resolution. The second
  // rectangle holds the full-proof silhouette; both fit in the original texture unit.
  const matte = await workingPair(portrait, source, W, H, join(root, name + ".webp"));
  const atlas = Buffer.alloc(W * (H + h) * 3);
  for (let y = 0; y < h; y++) data.copy(atlas, y * W * 3, y * w * 3, (y + 1) * w * 3);
  const contour = signedContour(matte, W, H);
  for (let i = 0; i < matte.length; i++) {
    const pixel = (W * h + i) * 3;
    atlas[pixel] = matte[i];
    atlas[pixel + 1] = contour[i];
  }
  await sharp(atlas, { raw: { width: W, height: H + h, channels: 3 } })
    .png()
    .toFile(join(root, "ink", name + "-graphite-register.png"));
}
async function generate() {
  const fibre = await pixels("promise-portrait", 450, 800);
  await Promise.all([false, true].flatMap((p) => [separate(p, true, fibre), separate(p, false, fibre)]));
}
generate().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
