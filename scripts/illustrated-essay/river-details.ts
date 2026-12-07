// Rebuild the material beneath the moving cutouts from the original prints.
// Run with npx tsx scripts/illustrated-essay/river-details.ts.
import sharp from "sharp";
import { join } from "node:path";
import { detailBoxes, type DetailId } from "../../app/stories/the-weight-of-a-line/detail-layout";

const art = join(process.cwd(), "app/stories/the-weight-of-a-line/art");

// Follow the painted silhouette, including the hand-shaped gaps in the last map.
const silhouettes: Record<DetailId, string> = {
  notebook: `M380 73 Q391 59 411 61 Q504 58 616 59 Q647 57 648 79
    L674 394 Q677 410 658 414 Q531 416 397 418 Q383 417 377 426 Z`,
  measure: "", // The brass silhouette is traced against the print below.
  "second-reader": `M64 124 Q152 90 300 55 Q425 78 623 112
    Q542 178 399 266 Q237 214 64 124 Z`,
  november: `M157.3 284.1 L162.4 276 168.1 281 176.8 279 169.1 293.4
    167 292.2 163.2 294 160.7 294.2 Z`,
  memory: `M203 109 L266 96 320 89 381 76 447 68 506 55 563.5 47.8
    569 82 575 116 581 156 590 197 596.7 233.4
    550 240 487 250 430 261 379 269 306 280 232.4 288.2
    225 246 220 205 214 161 Z`,
  "next-crossing": `M184.1 237.7 L213.8 247.4 247.4 246.3 231.2 288.6
    215.4 287.5 221 270.9 207.8 286.7 204 286.5
    A8.5 8.5 0 1 0 187.7 283.8 L174.4 277.8 169.8 268.1 Z`,
};

// Lift the upper tracing to reveal the second map. The two sheets were painted
// in different perspectives; map each half of the back sheet to its counterpart.
type Point = readonly [number, number];
const front: Point[] = [
  [64, 124],
  [300, 55],
  [623, 112],
  [399, 266],
];
const back: Point[] = [
  [70, 193],
  [310, 134],
  [615, 201],
  [434, 329],
];
function tracingBelow(x: number, y: number): Point | undefined {
  for (const [i, j, k] of [
    [0, 1, 2],
    [0, 2, 3],
  ]) {
    const [ax, ay] = back[i],
      [bx, by] = back[j],
      [cx, cy] = back[k];
    const det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    const u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / det;
    const v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / det;
    if (u < 0 || v < 0 || u + v > 1) continue;
    return [
      front[i][0] * (1 - u - v) + front[j][0] * u + front[k][0] * v,
      front[i][1] * (1 - u - v) + front[j][1] * u + front[k][1] * v,
    ];
  }
}

function fold(value: number, span: number) {
  return Math.abs((value % (2 * span)) - span);
}

async function separate(id: DetailId) {
  const [x, y, w, h] = detailBoxes[id];
  const width = w * 2,
    height = h * 2;
  const { data: rgb, info } = await sharp(join(art, id + ".webp"))
    .removeAlpha()
    .extract({ left: x * 2, top: y * 2, width, height })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const margin = id === "next-crossing" ? 2.4 : id === "second-reader" ? 3.8 : id === "memory" ? 1 : 0;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${w} ${h}"><path d="${silhouettes[id]}" fill="white" stroke="white" stroke-width="${margin}" stroke-linejoin="round"/></svg>`;
  const matte = await sharp(Buffer.from(svg)).ensureAlpha().extractChannel(3).raw().toBuffer();
  if (id === "measure") {
    // Find both edges of each leg on every scanline, retaining brass highlights
    // inside them. Exclude the round hinge, which stays fixed above both legs.
    // The tips sit at a different angle to the thicker stems. Follow each
    // stem and its adjustment screw closely enough to exclude the cast shadow.
    const legs = [
      [
        [72, 309, 17],
        [151, 257, 16],
        [249, 195, 13],
        [272, 174, 18],
        [284, 174, 13],
        [339, 138, 8],
        [351, 132, 5],
        [378, 117, 2],
      ],
      [
        [72, 329, 17],
        [151, 386, 16],
        [247, 459, 13],
        [266, 478, 18],
        [277, 481, 13],
        [322, 514, 9],
        [350, 535, 3],
      ],
    ];
    for (const leg of legs) {
      let segment = 0;
      for (let row = (73 - y) * 2; row <= (leg[leg.length - 1][0] - y) * 2; row++) {
        const py = y + row / 2;
        while (py > leg[segment + 1][0]) segment++;
        const [startY, startX, startRadius] = leg[segment];
        const [endY, endX, endRadius] = leg[segment + 1];
        const t = (py - startY) / (endY - startY);
        const center = startX + (endX - startX) * t;
        const radius = startRadius + (endRadius - startRadius) * t;
        let first = width,
          last = -1;
        for (
          let col = Math.max(0, Math.floor((center - radius - x) * 2));
          col < Math.min(width, (center + radius - x) * 2);
          col++
        ) {
          const pixel = (row * width + col) * info.channels;
          const [red, green, blue] = rgb.subarray(pixel, pixel + 3);
          if (green < 169 && red - blue > 37 && red - green > 19) {
            first = Math.min(first, col);
            last = col;
          }
        }
        if (last < first) continue;
        for (let col = first - 4; col <= last + 4; col++) {
          const dist = Math.hypot((x + col / 2 - 318.5) / 19.5, (py - 72) / 19.5);
          const margin = Math.max(first - col, col - last, 0);
          const edge = margin < 3 ? 1 : margin === 3 ? 0.8 : 0.3;
          matte[row * width + col] = Math.round(255 * edge * Math.max(0, Math.min(1, (dist - 1) * 24)));
        }
      }
    }
  }

  // Propagate the nearest exposed paper into the silhouette. Only a narrow
  // strip is ever uncovered, so reflect its grain across the cut edge.
  const nearest = new Int32Array(width * height).fill(-1);
  const queue = new Int32Array(nearest.length);
  let head = 0,
    tail = 0;
  for (let i = 0; i < nearest.length; i++) {
    if (matte[i] < 8) {
      nearest[i] = i;
      queue[tail++] = i;
    }
  }
  while (head < tail) {
    const i = queue[head++];
    for (const n of [i - 1, i + 1, i - width, i + width]) {
      if (n < 0 || n >= nearest.length || nearest[n] !== -1) continue;
      if ((n === i - 1 && i % width === 0) || (n === i + 1 && n % width === 0)) continue;
      nearest[n] = nearest[i];
      queue[tail++] = n;
    }
  }
  const pixels = Buffer.alloc(width * height * 4);
  for (let i = 0; i < nearest.length; i++) {
    if (!matte[i]) continue;
    const edge = nearest[i],
      ex = edge % width,
      ey = Math.floor(edge / width);
    const dx = ex - (i % width),
      dy = ey - Math.floor(i / width);
    const reach = 1 + 3 / Math.max(1, Math.hypot(dx, dy));
    const sx = Math.max(0, Math.min(width - 1, Math.round(ex + dx * reach)));
    const sy = Math.max(0, Math.min(height - 1, Math.round(ey + dy * reach)));
    const sample = matte[sy * width + sx] < 8 ? sy * width + sx : edge;
    for (let c = 0; c < 3; c++) pixels[i * 4 + c] = rgb[sample * info.channels + c];
    pixels[i * 4 + 3] = matte[i];
  }
  // Wide lifts uncover more than an edge. Paint the actual surface below
  // these three leaves instead of reflecting their old outlines into the gap.
  if (id === "next-crossing" || id === "notebook" || id === "second-reader") {
    const whole = await sharp(join(art, id + ".webp"))
      .removeAlpha()
      .raw()
      .toBuffer();
    for (let i = 0; i < matte.length; i++) {
      if (!matte[i]) continue;
      const px = x + (i % width) / 2,
        py = y + Math.floor(i / width) / 2;
      let donor: Point;
      let tint: Point | undefined;
      if (id === "next-crossing") donor = [px + 88, py];
      else if (id === "notebook") donor = [246 + fold(px, 55), 86 + fold(py, 49)];
      else {
        const lower = tracingBelow(px, py);
        donor = lower ?? [64 + fold(px, 34), 90 + fold(py, 17)];
        if (lower) tint = [0.91, 0.73]; // golden vellum through the upper sheet
      }
      const offset = 3 * (Math.round(donor[1] * 2) * 1536 + Math.round(donor[0] * 2));
      // Match the untouched vellum at the cut. Only the newly revealed part
      // farther under the top sheet needs the reconstructed second drawing.
      const edge = nearest[i];
      const distance = Math.hypot(
        (i % width) - (edge % width),
        Math.floor(i / width) - Math.floor(edge / width),
      );
      const blend = id === "second-reader" ? Math.min(1, distance / 12) : 1;
      for (let c = 0; c < 3; c++) {
        const pigment = whole[offset + c];
        const color = tint && c > 0 ? pigment * tint[c - 1] : pigment;
        pixels[i * 4 + c] = Math.round(pixels[i * 4 + c] * (1 - blend) + color * blend);
      }
    }
  }
  await sharp(pixels, { raw: { width, height, channels: 4 } })
    .webp({ quality: 85, alphaQuality: 100, effort: 5 })
    .toFile(join(art, id + "-cut.webp"));
}

Promise.all((Object.keys(detailBoxes) as DetailId[]).map(separate)).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
