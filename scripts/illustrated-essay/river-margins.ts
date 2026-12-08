// Extend the pigment at the edge of each mobile print onto its page. Only
// the margins are baked: the original, animated drawing occupies the centre.
// Run with node --import tsx scripts/illustrated-essay/river-margins.ts.
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { portraitFrames } from "../../app/stories/the-weight-of-a-line/portrait-frames";

const art = join(process.cwd(), "app/stories/the-weight-of-a-line/art");
const output = join(process.cwd(), "public/illustrations/the-weight-of-a-line/margins");
const side = 96, sky = 160, foreground = 288;
const drawingWidth = 440, drawingHeight = 320;
const width = side * 2 + drawingWidth, height = sky + drawingHeight + foreground;
const paperEdges = new Set(["low-water", "second-reader", "november", "memory"]);
const clamp = (n: number, max: number) => Math.min(max, Math.max(0, n));
const foregroundArt = join(process.cwd(), "scripts/illustrated-essay/art/river-foregrounds");

// These painted continuations use the same 440 × 288 lower panel as the
// border image. Carry the outermost pigment into the narrow side gutters.
async function loadForeground(id: string) {
  if (id === "cover" || id === "measure") return;
  return sharp(join(foregroundArt, id + ".webp"))
    .extend({ left: side, right: side, top: 0, bottom: 0, extendWith: "copy" })
    .removeAlpha().raw().toBuffer();
}

async function generate() {
  await mkdir(output, { recursive: true });
  const paper = sharp(join(art, "paper.webp")).removeAlpha();
  const grain = await paper.clone().raw().toBuffer();
  const stock = (await paper.stats()).channels.map(channel => channel.mean);

  for (const [id, [left, top, w, h]] of Object.entries(portraitFrames)) {
    const print = await sharp(join(art, id + ".webp")).resize(768, 512).removeAlpha().raw().toBuffer();
    const continuation = await loadForeground(id);
    const paint = Buffer.alloc(width * height * 3);
    const distances = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const u = (x - side) / drawingWidth, v = (y - sky) / drawingHeight;
        const distance = Math.max(0, (side - x) / side, (x - side - drawingWidth + 1) / side,
          (sky - y) / sky, (y - sky - drawingHeight + 1) / foreground);
        const i = y * width + x;
        distances[i] = distance;

        // Follow the bank beyond the window. Loose sheets end at their
        // deckled edge, where the underlying page is already visible.
        const bend = v > 1 ? .09 * distance * distance : 0;
        const px = Math.round(left + (u + bend) * w), py = Math.round(top + v * h);
        const belowPrint = continuation && v >= 1;
        const sx = clamp(px, 767), sy = clamp(py, belowPrint ? top + h - 1 : 511);
        const outsideSheet = !belowPrint && paperEdges.has(id) && (sx !== px || sy !== py);
        const src = 3 * (sy * 768 + sx);
        for (let c = 0; c < 3; c++) paint[i * 3 + c] = outsideSheet ? stock[c] : print[src + c];
      }
    }

    // Diffuse the extended field, so features inside the original painting
    // (especially the sun and the stones) cannot repeat in the margins.
    const soft = await sharp(paint, { raw: { width, height, channels: 3 } }).blur(12).raw().toBuffer();
    const result = Buffer.alloc(width * height * 4);
    for (let i = 0; i < distances.length; i++) {
      const distance = distances[i];
      if (!distance) continue;
      const t = Math.min(1, distance * 1.6);
      const fade = t * t * (3 - 2 * t);
      const soften = Math.min(1, distance * 8);
      const fibre = 3 * ((Math.floor(i / width) % 256) * 256 + i % width % 256);
      const lowerPixel = i - (sky + drawingHeight) * width;
      const depth = Math.max(0, Math.floor(lowerPixel / width)) / foreground;
      // Match the pigments at the seam, then release the correction over a
      // few brush widths. The foreground keeps its own texture from row one.
      const edgeMatch = Math.max(0, 1 - depth / .055) ** 2;
      // Dilute the watercolor under the caption while retaining its shapes
      // and the tooth of the original paper all the way down to the footer.
      const wash = .63 * Math.min(1, depth / .22);
      for (let c = 0; c < 3; c++) {
        const pigment = paint[i * 3 + c] * (1 - soften) + soft[i * 3 + c] * soften;
        let color = pigment + (stock[c] - pigment) * fade + (grain[fibre + c] - stock[c]) * soften;
        if (continuation && lowerPixel >= 0) {
          const firstRow = continuation[(i % width) * 3 + c];
          const joined = continuation[lowerPixel * 3 + c] + (color - firstRow) * edgeMatch;
          color = joined * (1 - wash) + grain[fibre + c] * wash;
        }
        result[i * 4 + c] = Math.round(clamp(color, 255));
      }
      result[i * 4 + 3] = 255;
    }
    await sharp(result, { raw: { width, height, channels: 4 } })
      .webp({ quality: 87, effort: 5 }).toFile(join(output, id + ".webp"));
  }
}

generate().catch(error => { console.error(error); process.exitCode = 1; });
