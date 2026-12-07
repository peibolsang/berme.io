// Cut the native forearm and pencil once, then rotate the cut about the elbow.
// Bake the stationary ground into each pose so fine pencil edges composite once.
import sharp from "sharp";
import { join } from "node:path";

const root = join(
  process.cwd(),
  "public/illustrations/after-the-engineer-leaves",
);
const editions = [
  {
    name: "threshold",
    size: [800, 450],
    origin: [458, 216],
    box: [454, 211, 59, 36],
    outline:
      "M5 38L84 34 107 99Q132 112 176 108L206 103 224 87 234 88 209 61 211 56 239 86Q255 90 256 99L254 104 272 126 271 131 250 111Q247 135 222 134L208 134 184 147 83 165 73 160 56 137Z",
    board: [300, 0, -0.77, 149, 135],
  },
  {
    name: "threshold-portrait",
    size: [450, 800],
    origin: [147, 574],
    box: [145, 569, 62, 33],
    outline:
      "M50 29L125 18 149 84Q174 98 220 97L246 94 269 77 275 77 252 54 255 51 281 76Q299 80 301 89L299 93 318 114 315 118 294 99Q288 122 264 122L251 121 227 133 129 148 121 144 106 120Z",
    board: [339, 0, -0.78, 134, 184],
  },
];

async function separate({
  name,
  size,
  origin,
  box,
  outline,
  board,
}: (typeof editions)[number]) {
  const scale = 4;
  const [x0, y0, w, h] = box;
  const width = w * scale,
    height = h * scale;
  const source = await sharp(join(root, name + ".webp"))
    .resize(size[0] * scale, size[1] * scale, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer();
  const mask = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%"/><g transform="translate(${origin[0] - x0} ${origin[1] - y0}) scale(${1 / 7})"><path d="${outline}" fill="white" stroke="white" stroke-width="12" stroke-linejoin="round"/></g></svg>`,
    ),
  )
    .greyscale()
    .raw()
    .toBuffer();
  const sample = (x: number, y: number, c: number) =>
    source[
      3 * (Math.floor(y * scale) * size[0] * scale + Math.floor(x * scale)) + c
    ];
  const bare = Buffer.alloc(width * height * 3);
  const native = Buffer.alloc(width * height * 3);
  const matte = Buffer.alloc(width * height);
  for (let i = 0; i < width * height; i++) {
    const x = x0 + ((i % width) + 0.5) / scale,
      y = y0 + (Math.floor(i / width) + 0.5) / scale;
    const px = (x - origin[0]) * 7,
      py = (y - origin[1]) * 7;
    const boardEdge = board[0] + board[2] * (py - board[1]);
    const coverage = (edge: number) => Math.min(1, Math.max(0, 0.5 + edge / 6));
    const page = coverage(px - boardEdge);
    const desk = coverage(py - board[3]) * coverage(px - board[4]);
    // Clear the full antialiased footprint of the old graphite point, including
    // the pale compression halo just outside its painted silhouette.
    const tip = name === "threshold" ? [271, 129] : [316, 116];
    const along = Math.max(
      0,
      Math.min(
        1,
        ((tip[0] - px) * 21 + (tip[1] - py) * 25) / (21 ** 2 + 25 ** 2),
      ),
    );
    const nibArea = Math.min(
      1,
      Math.max(
        0,
        (7 - Math.hypot(px - tip[0] + 21 * along, py - tip[1] + 25 * along)) /
          3,
      ),
    );
    const erase = Math.max(mask[i] / 255, nibArea);
    let distance = 0;
    for (let c = 0; c < 3; c++) {
      const green = sample(
        origin[0] + 22 + (x % 2),
        origin[1] + 4 + (y % 3),
        c,
      );
      const cream = sample(
        origin[0] + 48 + (x % 3),
        origin[1] + 11 + (y % 3),
        c,
      );
      const edge = sample(
        origin[0] + 48 + (x % 2),
        Math.min(y, origin[1] + board[3] / 7 + 2.7),
        c,
      );
      const wall = green + (cream - green) * page;
      const back = wall + (edge - wall) * desk;
      const correction = back - sample(x, y, c);
      native[3 * i + c] = sample(x, y, c);
      bare[3 * i + c] = Math.round(native[3 * i + c] + correction * erase);
      distance = Math.max(distance, Math.abs(correction));
    }
    const alpha =
      (mask[i] / 255) * Math.min(1, Math.max(0, (distance - 7) / 37));
    matte[i] = Math.round(255 * alpha);
  }
  const elbow = name === "threshold" ? [470.7, 234.7] : [165.6, 591.2];
  const frames = 16;
  const atlas = Buffer.alloc(width * height * frames * 3);
  const clamp = (x: number) => Math.max(0, Math.min(1, x));
  for (let frame = 0; frame < frames; frame++) {
    for (let i = 0; i < matte.length; i++) {
      const px = i % width,
        py = Math.floor(i / width);
      const dx = x0 + (px + 0.5) / scale - elbow[0],
        dy = y0 + (py + 0.5) / scale - elbow[1];
      const flex = clamp((dx + 3) / 5);
      const angle =
        ((0.152 * frame) / (frames - 1)) * flex * flex * (3 - 2 * flex);
      const ex = scale * ((Math.cos(angle) - 1) * dx - Math.sin(angle) * dy);
      const ey = scale * (Math.sin(angle) * dx + (Math.cos(angle) - 1) * dy);
      const x = px + ex,
        y = py + ey;
      const tile =
        ((Math.floor(frame / 4) * height + py) * width * 4 +
          (frame % 4) * width +
          px) *
        3;
      native.copy(atlas, tile, i * 3, i * 3 + 3);
      if (!angle || x < 0 || y < 0 || x >= width - 1 || y >= height - 1)
        continue;
      const left = Math.floor(x),
        top = Math.floor(y),
        u = x - left,
        v = y - top;
      const index = top * width + left;
      const donors = [index, index + 1, index + width, index + width + 1];
      const weights = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v];
      const settle = clamp(Math.hypot(ex, ey) / 1.8);
      for (let c = 0; c < 3; c++) {
        let delta = bare[i * 3 + c] - native[i * 3 + c];
        for (let k = 0; k < 4; k++) {
          const at = donors[k],
            alpha = matte[at] / 255;
          if (!alpha) continue;
          delta +=
            weights[k] *
            (native[at * 3 + c] -
              bare[at * 3 + c] +
              alpha * (bare[at * 3 + c] - bare[i * 3 + c]));
        }
        atlas[tile + c] = Math.max(
          0,
          Math.min(255, Math.round(native[i * 3 + c] + delta * settle)),
        );
      }
    }
  }
  // The moving ink alone can replace the room. Include its antialiased edge
  // so a subpixel difference between the browser and the proof leaves no halo.
  const support = Buffer.alloc(width * height);
  for (let frame = 1; frame < frames; frame++) {
    for (let i = 0; i < support.length; i++) {
      const tile =
        (Math.floor(frame / 4) * height + Math.floor(i / width)) * width * 4 +
        (frame % 4) * width +
        (i % width);
      if (
        [0, 1, 2].some(
          (c) => Math.abs(atlas[tile * 3 + c] - native[i * 3 + c]) > 2,
        )
      )
        support[i] = 255;
    }
  }
  for (let i = 0; i < support.length; i++) if (matte[i] > 4) support[i] = 255;
  const grown = Buffer.alloc(support.length);
  for (let i = 0; i < support.length; i++) {
    const x = i % width,
      y = Math.floor(i / width);
    for (let dy = -5; dy <= 5 && !grown[i]; dy++) {
      if (y + dy < 0 || y + dy >= height) continue;
      const start = (y + dy) * width + Math.max(0, x - 5);
      const end = (y + dy) * width + Math.min(width, x + 6);
      if (support.subarray(start, end).includes(255)) grown[i] = 255;
    }
  }
  const feather = await sharp(grown, { raw: { width, height, channels: 1 } })
    .blur(1.4)
    .greyscale()
    .raw()
    .toBuffer();
  const rgba = Buffer.alloc((atlas.length / 3) * 4);
  for (let pixel = 0; pixel < rgba.length / 4; pixel++) {
    const col = pixel % (width * 4),
      row = Math.floor(pixel / (width * 4));
    atlas.copy(rgba, 4 * pixel, 3 * pixel, 3 * pixel + 3);
    rgba[4 * pixel + 3] =
      128 +
      Math.round((feather[(row % height) * width + (col % width)] * 127) / 255);
  }
  await sharp(rgba, {
    raw: { width: width * 4, height: height * 4, channels: 4 },
  })
    .webp({ lossless: true })
    .toFile(join(root, "ink", name + "-writer.webp"));
}
Promise.all(editions.map(separate)).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
