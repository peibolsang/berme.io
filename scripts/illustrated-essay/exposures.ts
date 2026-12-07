// Rebuild the small exposure maps with: node --import tsx scripts/illustrated-essay/exposures.ts
// Only these timing maps are low resolution. The colour plates are sampled at their original resolution.
import sharp from "sharp";
import { subjects } from "./subjects";
import { join } from "node:path";
import { directions, type Cue } from "../../app/experiments/after-the-engineer-leaves/direction";
import { plates } from "../../app/experiments/after-the-engineer-leaves/essay";

const root = join(process.cwd(), "public/illustrations/after-the-engineer-leaves");
const clamp = (v: number) => Math.min(1, Math.max(0, v));
type Plane = readonly [string, number];

// Different print surfaces catch the change in light at different moments.
// Keep a hand, its cuff, and the paper it holds on the same exposure.
function planes(index: number, portrait: boolean, arrival: boolean): readonly Plane[] {
  const p = portrait;
  switch (index) {
    case 0:
      return [
        [p ? "M104 488L222 471V620H105Z" : "M404 116L525 99V304H403Z", 0.56],
        [p ? "M0 611Q65 590 92 646L76 791H0Z" : "M286 252Q344 234 377 274L415 422 302 432Z", 0.82],
      ];
    case 1:
      return [
        [p ? "M0 0H326V135L1 279Z" : "M0 0H344V181L0 313Z", arrival ? 0.19 : 0.63],
        [p ? "M28 306L99 314 154 404 48 399Z" : "M37 307L104 314 153 392 58 386Z", arrival ? 0.72 : 0.17],
      ];
    case 2:
      return [
        [p ? "M55 84H416L420 501 38 501Z" : "M128 57L658 54 689 224 96 233Z", arrival ? 0.31 : 0.64],
        [p ? "M37 511L420 514 427 727 28 730Z" : "M98 236L691 231 711 406 83 406Z", arrival ? 0.52 : 0.3],
      ];
    case 3:
      return [
        [
          p
            ? "M0 32L147 185 217 243 198 272 142 275 0 202Z"
            : "M0 0H196L356 100 467 193 435 215 344 213 0 50Z",
          arrival ? 0.5 : 0.36,
        ],
        [
          p
            ? "M450 86V218L410 214 356 238 281 264 265 241 295 194 371 180Z"
            : "M762 0H800V125L744 139 701 150 607 183 541 189 554 128 624 90 689 84Z",
          arrival ? 0.3 : 0.59,
        ],
      ];
    case 4:
      return [
        [p ? "M0 0H450V483H0Z" : "M0 0H800V275H0Z", arrival ? 0.8 : 0.22],
        [
          p ? "M95 645L240 660 271 681V711L97 711Z" : "M92 350L217 352 264 378 257 409 89 399Z",
          arrival ? 0.25 : 0.76,
        ],
      ];
    case 5:
      return [
        [
          p ? "M0 292Q111 305 198 326L248 441 281 800H0Z" : "M0 274L448 313Q475 310 493 359L541 450H0Z",
          arrival ? 0.79 : 0.66,
        ],
        [
          p ? "M98 110Q140 39 186 35L235 88V253H98Z" : "M231 77Q265 7 315 3Q374 12 407 78V233H232Z",
          arrival ? 0.21 : 0.76,
        ],
      ];
    case 6:
      return [
        [
          p
            ? "M0 569L74 561 120 652 184 637 192 702 117 743 10 756Z"
            : "M315 240L383 249 408 312 487 304 505 382 437 424 328 416Z",
          0.82,
        ],
        [p ? "M346 469L450 449V553H332Z" : "M700 161L800 136V245H684Z", arrival ? 0.67 : 0.21],
      ];
    case 7:
      return [
        [p ? "M0 0H100L113 18V506L0 620Z" : "M0 0H369V450H0Z", 0.85],
        [p ? "M184 236L450 223V254L183 258Z" : "M497 235L800 218V248H499Z", 0.31],
      ];
    default:
      return [];
  }
}

// Chamfer distance in proof pixels, measured from the real painted silhouette.
function distance(mask: Buffer, w: number, h: number) {
  const d = Float32Array.from(mask, (v) => (v > 100 ? 0 : w + h));
  for (let pass = 0; pass < 2; pass++) {
    const sign = pass === 0 ? 1 : -1;
    for (let row = 0; row < h; row++)
      for (let col = 0; col < w; col++) {
        const x = sign === 1 ? col : w - 1 - col,
          y = sign === 1 ? row : h - 1 - row,
          i = y * w + x;
        if (col) d[i] = Math.min(d[i], d[i - sign] + 1);
        if (row) {
          d[i] = Math.min(d[i], d[i - sign * w] + 1);
          if (col) d[i] = Math.min(d[i], d[i - sign * (w + 1)] + Math.SQRT2);
          if (col + 1 < w) d[i] = Math.min(d[i], d[i - sign * (w - 1)] + Math.SQRT2);
        }
      }
  }
  return d;
}

async function silhouettes(path: string, W: number, H: number, w: number, h: number, feather = 0) {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    w +
    '" height="' +
    h +
    '" viewBox="0 0 ' +
    W +
    " " +
    H +
    '"><rect width="100%" height="100%" fill="black"/><path d="' +
    path +
    '" fill="white"/></svg>';
  const mask = sharp(Buffer.from(svg)).removeAlpha().greyscale();
  return (feather ? mask.blur(feather) : mask).raw().toBuffer();
}

async function exposure(cue: Cue, shapes: readonly Plane[], W: number, H: number, w: number, h: number) {
  const outline = await silhouettes(cue.outline, W, H, w, h);
  const distances = distance(outline, w, h);
  const quantile = Float32Array.from(distances).sort()[Math.floor(distances.length * 0.97)] || 1;
  const planes = await Promise.all(
    shapes.map(async ([path, at]) => ({ at, mask: await silhouettes(path, W, H, w, h, 7) })),
  );
  return Uint8Array.from(distances, (d, i) => {
    const x = (i % w) / w,
      y = Math.floor(i / w) / h;
    const run = clamp(d / quantile);
    let at = 0.12 + 0.72 * Math.pow(run, 0.73) + (0.5 - x) * cue.tilt * 0.17 + (y - 0.5) * 0.09;
    for (const plane of planes) {
      const amount = (plane.mask[i] / 255) * 0.37;
      at = at * (1 - amount) + (plane.at + (0.5 - x) * 0.065) * amount;
    }
    return Math.round(255 * clamp(at));
  });
}

async function run() {
  for (const vertical of [false, true]) {
    const W = vertical ? 450 : 800,
      H = vertical ? 800 : 450,
      w = W / 2,
      h = H / 2;
    const scores = directions(vertical);
    for (const [index, plate] of plates.entries()) {
      const score = scores[index],
        name = plate.id + (vertical ? "-portrait" : "");
      const [arrival, departure] = await Promise.all([
        exposure(score.enter, planes(index, vertical, true), W, H, w, h),
        exposure(score.leave, planes(index, vertical, false), W, H, w, h),
      ]);
      const people = await silhouettes(subjects[vertical ? 1 : 0][index], W, H, w, h, 2);
      const map = Buffer.alloc(w * h * 3);
      for (let i = 0; i < arrival.length; i++) {
        map[i * 3] = arrival[i];
        map[i * 3 + 1] = departure[i];
        map[i * 3 + 2] = people[i];
      }
      await sharp(map, { raw: { width: w, height: h, channels: 3 } })
        .png({ compressionLevel: 9 })
        .toFile(join(root, "ink", name + "-exposure.png"));
    }
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
