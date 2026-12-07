// Regenerate with node --import tsx scripts/illustrated-essay/window-arch.ts
import sharp from "sharp";
import { registerForeground } from "./register-foreground";
import { sharedRooms } from "./subjects";
import { join } from "node:path";
import {
  landscapeArch,
  portraitArch,
  type ArchProof,
} from "../../app/experiments/after-the-engineer-leaves/arch-proofs";


const root = join(process.cwd(), "public/illustrations/after-the-engineer-leaves");
const clamp = (n: number) => Math.min(1, Math.max(0, n));

// A shape-preserving Hermite interpolation leaves the crown level and the shoulders tangent.
function profile(trace: ArchProof["inside"], x: number) {
  const end = trace.length - 1;
  if (x <= trace[0][0]) return trace[0][1];
  if (x >= trace[end][0]) return trace[end][1];
  let i = 0;
  while (x > trace[i + 1][0]) i++;
  const slope = (j: number) => (trace[j + 1][1] - trace[j][1]) / (trace[j + 1][0] - trace[j][0]);
  const tangent = (j: number) => {
    if (!j) return slope(0);
    if (j === end) return slope(end - 1);
    const a = slope(j - 1),
      b = slope(j);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [x0, y0] = trace[i],
    [x1, y1] = trace[i + 1];
  const d = x1 - x0,
    t = (x - x0) / d,
    u = 1 - t;
  return (
    u * u * (1 + 2 * t) * y0 +
    u * u * t * d * tangent(i) +
    t * t * (3 - 2 * t) * y1 -
    t * t * u * d * tangent(i + 1)
  );
}

async function prepare(vertical: boolean) {
  const spec = vertical ? portraitArch : landscapeArch;
  const W = vertical ? 450 : 800,
    H = vertical ? 800 : 450;
  const edition = vertical ? "-portrait" : "";
  const [left, right] = [spec.outside[0][0], spec.outside.at(-1)![0]];
  const innerLeft = spec.inside[0][0],
    innerRight = spec.inside.at(-1)![0];
  const [xl, top, xr, bottom] = spec.sill;
  const [p0, p1, p2, p3] = spec.posts;
  // Store two 16-bit heights as opaque RGB rows. Padding keeps the two curves separate under minification.
  const width = 1536,
    rows = 32,
    scan = Buffer.alloc(width * rows * 3);
  for (let col = 0; col < width; col++) {
    const x = left + ((right - left) * col) / (width - 1);
    for (let row = 0; row < rows; row++) {
      const y = profile(row < rows / 2 ? spec.outside : spec.inside, x);
      const n = Math.round(((y + 128) / 512) * 65535),
        i = (row * width + col) * 3;
      scan[i] = n >> 8;
      scan[i + 1] = n & 255;
    }
  }
  await sharp(scan, { raw: { width, height: rows, channels: 3 } })
    .png()
    .toFile(join(root, "ink", "second-shop" + edition + "-arch-profile.png"));

  for (const [scene, id] of [
    [4, "choice"],
    [5, "waiting"],
  ] as const) {
    const name = id + edition;
    const { data: rgb, info } = await sharp(join(root, name + ".webp"))
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const { width: w, height: h } = info;
    const human = sharedRooms[vertical ? 1 : 0][scene - 4];
    const propPath =
      scene === 4
        ? vertical
          ? "M0 450H81V645H450V800H0Z M0 360L24 358 23 450H0Z M30 450L50 379 56 450Z"
          : "M0 159H83V337H800V450H0Z M0 68L29 65 31 159H0Z M32 159L52 88 58 159Z"
        : vertical
          ? "M0 285L211 312 278 348 450 426V800H0Z M0 93H78V136H0Z"
          : "M0 271L427 306 490 313 546 450H0Z M0 88H114L148 118V142H0Z";
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      w +
      '" height="' +
      h +
      '" viewBox="0 0 ' +
      W +
      " " +
      H +
      '"><rect width="100%" height="100%" fill="black"/><g fill="white"><path d="' +
      human +
      '"/><path d="' +
      propPath +
      '"/>' +
      "</g></svg>";
    const coarse = await sharp(Buffer.from(svg)).removeAlpha().greyscale().raw().toBuffer();
    const person = await registerForeground(rgb, coarse, w, h);
    const out = Buffer.alloc(w * h * 4);
    const texel = (x: number, y: number) =>
      3 *
      (Math.min(h - 1, Math.max(0, Math.floor((y * h) / H))) * w +
        Math.min(w - 1, Math.max(0, Math.floor((x * w) / W))));
    const insideBand = (n: number, lo: number, hi: number) =>
      clamp((n - lo + 0.5) * 1.5) * clamp((hi - n + 0.5) * 1.5);
    for (let xx = 0; xx < w; xx++) {
      const x = ((xx + 0.5) * W) / w,
        upper = profile(spec.outside, x);
      const lower = x < innerLeft || x > innerRight ? spec.foot : profile(spec.inside, x);
      for (let yy = 0; yy < h; yy++) {
        const y = ((yy + 0.5) * H) / h,
          i = yy * w + xx,
          c = i * 3;
        const r = rgb[c],
          g = rgb[c + 1],
          b = rgb[c + 2];
        const fg = person[i] / 255;
        let donor = c,
          removal = 0;
        if (scene === 4) {
          const sill = insideBand(x, xl, xr) * insideBand(y, top, bottom);
          const post = Math.max(insideBand(x, p0, p1), insideBand(x, p2, p3)) * clamp(bottom - y + 1);
          // Keep the skyline at the height where it was painted. Only the two posts and the sill lift.
          const sideX = x < p1 + 1 ? x + p1 - p0 + 5 : x > p2 - 1 ? x - (p3 - p2) - 5 : x;
          const diagonal = !vertical && x < p1 + 1 && y < 59 ? -0.33 * (sideX - x) : 0;
          donor = texel(sideX, sill > 0.1 ? top - 3.2 + (y - top) * 0.15 : y + diagonal);
          removal = Math.max(sill, post) * (1 - fg);
        } else {
          const pigment = clamp((g - r + 11) / 11) * clamp((157 - r) / 24) * clamp((g - b + 1) / 11);
          const band = insideBand(x, left - 1, right + 1) * insideBand(y, upper - 2, lower + 2);
          // Repaint the strip under the masonry with grain from the adjoining plaster pier.
          // The original colour is retained wherever a person or a bolt of cloth covers that pier.
          donor = texel(
            (vertical ? 247 : 479) + (((xx + Math.floor(yy / 31)) % 18) * W) / w,
            Math.min(y, vertical ? 78 : 85),
          );
          removal = band * pigment * (1 - fg);
        }
        for (let k = 0; k < 3; k++)
          out[i * 4 + k] = Math.round(128 + (rgb[donor + k] - rgb[c + k]) * removal * 0.49);
        out[i * 4 + 3] = 255 - Math.round(126 * fg);
      }
    }
    await sharp(out, { raw: { width: w, height: h, channels: 4 } })
      .webp({ lossless: true, effort: 5 })
      .toFile(join(root, "ink", name + "-arch-plate.webp"));
  }
}
async function run() {
  await prepare(false);
  await prepare(true);
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
