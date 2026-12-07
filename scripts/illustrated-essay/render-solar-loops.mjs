// Reprint each solar plate. Run with Node and ffmpeg on PATH.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, readdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = fileURLToPath(new URL("../../", import.meta.url));
const art = path.join(root, "app/stories/a-spot-on-the-sun/art");
const output = path.join(root, "public/illustrations/a-spot-on-the-sun");
const impressionsPerSecond = 4;
const exposures = [0, 1, 2, 3, 1, 4, 0, 2, 4, 1, 3, 2];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Each pair gives the centre and radii of a detail in the wide and tall plates.
const motifs = {
  cover:      [[.73, .49, .60, .85], [.50, .72, .68, .42]],
  projection: [[.66, .68, .22, .26], [.51, .74, .32, .23]],
  notice:     [[.73, .54, .28, .36], [.54, .74, .40, .25]],
  tables:     [[.77, .45, .26, .38], [.52, .76, .40, .22]],
  nights:     [[.73, .51, .26, .46], [.52, .70, .39, .31]],
  return:     [[.456, .613, .50, .81], [.275, .709, .53, .47]],
  ellipse:    [[.73, .50, .29, .41], [.5, .76, .4, .25]],
  distance:   [[.76, .56, .28, .40], [.5, .76, .4, .25]],
};
const pressureWeights = [0, .84, -1, .62, -.42];

// Three independent smooth fields control the edge, ink load and cool overprint.
async function pressureField(width, height, drawing) {
  const across = Math.ceil(width / 47);
  const down = Math.ceil(height / 47);
  const values = Buffer.alloc(across * down * 3);
  let seed = 1931 + drawing * 991;
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    values[i] = seed >>> 24;
  }
  return sharp(values, { raw: { width: across, height: down, channels: 3 } })
    .resize(width, height, { fit: "fill", kernel: "cubic" }).raw().toBuffer();
}

async function expose(pixels, light, width, height, drawing, motif, protectMarks) {
  const field = await pressureField(width, height, drawing);
  const ink = Buffer.from(pixels);
  const scale = Math.max(width, height) / 1440;
  const portrait = height > width;
  const [cx, cy, rx, ry] = motif.map((v, i) => v * (i % 2 ? height : width));
  // Limit swelling in print pixels so a large disc moves no farther than a fine rule.
  const swellPerPixel = pressureWeights[drawing] * 5.2 * scale / Math.max(rx, ry);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      const i = p * 3;
      // The type margin and the space between the two observations stay registered.
      const printed = clamp(portrait ? (y / height - .43) * 10 : (x / width - .30) * 8, 0, 1);
      const dx = x - cx, dy = y - cy;
      const register = protectMarks ? clamp((Math.hypot(dx / rx, dy / ry) - .22) * 9, 0, 1) : 1;
      const amount = printed * register;
      if (amount === 0) continue;
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
      const edgeX = light[y * width + Math.min(width - 1, x + 2)] - light[y * width + Math.max(0, x - 2)];
      const edgeY = light[Math.min(height - 1, y + 2) * width + x] - light[Math.max(0, y - 2) * width + x];
      const length = Math.max(16, Math.hypot(edgeX, edgeY));
      const pressure = (field[i] - 127.5) / 127.5;
      const load = (field[i + 1] - 127.5) / 127.5;
      const tone = (field[i + 2] - 127.5) / 127.5;

      // Sample across each stroke's own edge. A heavier impression thickens
      // both sides of a dark line without moving its centre or the camera.
      const inside = Math.max(0, 1 - (dx / rx) ** 2 - (dy / ry) ** 2);
      const swell = swellPerPixel * inside ** 2;
      const stroke = scale * .9 * pressure / length;
      const sx = clamp(x + amount * (dx * swell + stroke * edgeX), 0, width - 1);
      const sy = clamp(y + amount * (dy * swell + stroke * edgeY), 0, height - 1);
      const x0 = Math.floor(sx), y0 = Math.floor(sy);
      const a = (y0 * width + x0) * 3;
      const right = x0 === width - 1 ? 0 : 3;
      const below = y0 === height - 1 ? 0 : width * 3;
      const tx = sx - x0, ty = sy - y0;
      const pigment = .24 + .76 * Math.min(1, (255 - Math.min(r, g, b)) / 210);
      for (let c = 0; c < 3; c++) {
        const top = pixels[a + c] * (1 - tx) + pixels[a + right + c] * tx;
        const bottom = pixels[a + below + c] * (1 - tx) + pixels[a + right + below + c] * tx;
        const base = top * (1 - ty) + bottom * ty;
        const hue = c === 0 ? -5.8 : c === 1 ? 4.8 : 2.6;
        const deposit = load * (8.2 + .02 * (base - light[p])) + tone * hue;
        ink[i + c] = clamp(Math.round(base + amount * pigment * deposit), 0, 255);
      }
    }
  }
  return sharp(ink, { raw: { width, height, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
}

async function render(file) {
  const { data, info: { width, height } } = await sharp(path.join(art, file))
    .resize({ width: 1440, height: 1440, fit: "inside", withoutEnlargement: true })
    .removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const light = new Uint8Array(width * height);
  for (let p = 0; p < light.length; p++) {
    light[p] = .299 * data[3 * p] + .587 * data[3 * p + 1] + .114 * data[3 * p + 2];
  }
  const drawings = [];
  const id = file.replace(/(?:-portrait)?\.webp$/, "");
  const motif = motifs[id][height > width ? 1 : 0];
  const protectMarks = id === "cover" || id === "return";
  for (let i = 0; i < pressureWeights.length; i++) drawings.push(await expose(data, light, width, height, i, motif, protectMarks));

  const target = path.join(output, file.replace(/\.webp$/, ".mp4"));
  const temporary = target.replace(/\.mp4$/, `.${process.pid}.partial.mp4`);
  const encoder = spawn(process.env.FFMPEG_BIN || "ffmpeg", [
    "-y", "-hide_banner", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(impressionsPerSecond),
    "-c:v", "png", "-i", "pipe:0", "-an", "-vf", "scale=out_color_matrix=bt709:out_range=tv",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "20",
    "-refs", "8", "-bf", "0", "-movflags", "+faststart", temporary,
  ], { stdio: ["pipe", "ignore", "inherit"] });
  try {
    const [[code]] = await Promise.all([
      once(encoder, "close"),
      pipeline(Readable.from(exposures.map(index => drawings[index])), encoder.stdin),
    ]);
    if (code !== 0) throw new Error(`ffmpeg exited with ${code}`);
    await rename(temporary, target);
    console.log(path.basename(target));
  } finally {
    await rm(temporary, { force: true });
  }
}

await mkdir(output, { recursive: true });
// Pass plate names to reprint just those editions, or omit them for the whole book.
const selected = new Set(process.argv.slice(2));
const plates = (await readdir(art)).filter(file => file.endsWith(".webp")).sort();
for (const name of selected) {
  if (!plates.includes(`${name}.webp`)) throw new Error(`Unknown solar plate: ${name}`);
}
for (const file of plates) {
  if (!selected.size || selected.has(file.replace(/(?:-portrait)?\.webp$/, ""))) await render(file);
}
