// Rebuild the three small liftable details from the original, full-size prints.
// Each matte has a few clear pixels around its photographed edge for the excursion.
import sharp from "sharp";
import { join } from "node:path";
import { breezeCuts } from "../../app/experiments/after-the-engineer-leaves/breeze";

const root = join(process.cwd(), "public/illustrations/after-the-engineer-leaves");
const shapes: Record<string, string> = {
  pattern: "M545 103H670V187H545Z",
  "pattern-portrait": "M227 136H417V240H227Z",
  satchel: "M379 281L419 278.5 421 285 381 287Z",
  "satchel-portrait": "M70 615Q96 614 116.3 607L118 615 73 624Z",
  "carry-on": "M441 166L455 165L469 178V195H441L439 173Z",
  "carry-on-portrait": "M185 173L198 172L209 179V199H186L182 182Z",
};
async function prepare(name: string) {
  const { box } = breezeCuts[name],
    portrait = name.endsWith("-portrait");
  const w = portrait ? 450 : 800,
    h = portrait ? 800 : 450;
  const { data: ink, info } = await sharp(join(root, name + ".webp"))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const sx = info.width / w,
    sy = info.height / h;
  const width = Math.round(box[2] * sx),
    height = Math.round(box[3] * sy);
  const matte = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${box.join(" ")}" preserveAspectRatio="none"><path fill="white" d="${shapes[name]}"/></svg>`,
    ),
  )
    .extractChannel(3)
    .raw()
    .toBuffer();
  const pattern = name.startsWith("pattern"),
    bag = name.startsWith("satchel");
  const stock = pattern
    ? await sharp(join(root, "promise" + (portrait ? "-portrait" : "") + ".webp"))
        .removeAlpha()
        .raw()
        .toBuffer()
    : ink;
  const rgba = Buffer.alloc(width * height * 4);
  const foliage = !bag && !pattern ? Buffer.alloc(width * height) : undefined;
  const pixel = (x: number, y: number) => 3 * (Math.floor(y * sy) * info.width + Math.floor(x * sx));
  for (let row = 0; row < height; row++)
    for (let col = 0; col < width; col++) {
      const i = row * width + col,
        x = box[0] + ((col + 0.5) * box[2]) / width,
        y = box[1] + ((row + 0.5) * box[3]) / height;
      // The bare pattern is a registered clean plate. Behind the leaves the window
      // bars are vertical, so a donor from the same column preserves their exact edge.
      let donorY = y;
      if (bag) {
        const top = portrait ? 615.9 - 0.0043 * (x - 70) * (x - 70) : 281.3 - 0.038 * (x - 381);
        donorY = top - 2.4 - (row % 4) / sy;
      } else if (foliage) donorY = (portrait ? 201.2 : 196.6) + (y - box[1]) * 0.045;
      const donor = pixel(x, donorY),
        original = pixel(x, y);
      let coverage = matte[i] / 255;
      if (pattern) {
        // The darker sewn cloth and its existing shadow lift off the pale
        // pattern. Leave the grain outside that silhouette on the page.
        const contrast = stock[donor + 1] - ink[original + 1];
        coverage *= Math.max(0, Math.min(1, (contrast - 12) / 26));
      }
      if (bag) coverage *= Math.max(0, Math.min(1, (ink[original + 1] - stock[donor + 1] - 8) / 52));
      if (foliage) foliage[i] = coverage > 0 && ink[original + 2] < 98 ? 255 : 0;
      for (let k = 0; k < 3; k++) rgba[i * 4 + k] = stock[donor + k];
      // Keep clean RGB even where coverage is zero during browser image decoding.
      rgba[i * 4 + 3] = 128 + Math.round(coverage * 127);
    }
  if (foliage) {
    // Let the antialiased edge travel with the leaf. The cream pane and the
    // adjacent vertical window bar stay fixed even where their colours differ.
    const edge = await sharp(foliage, { raw: { width, height, channels: 1 } })
      .erode(2)
      .blur(0.5)
      .greyscale()
      .raw()
      .toBuffer();
    for (let i = 0; i < edge.length; i++) {
      const col = i % width,
        row = Math.floor(i / width);
      const x = box[0] + ((col + 0.5) * box[2]) / width,
        y = box[1] + ((row + 0.5) * box[3]) / height;
      const c = pixel(x, y);
      rgba[i * 4 + 3] = 128 + Math.round((edge[i] * 127) / 255);
      // Reconstruct the tiny area the moving contour can uncover from bare ink
      // immediately above and below it, in the same column of the window.
      let above = c,
        below = c;
      const stride = info.width * 3;
      while (above > c - stride * 125 && ink[above + 2] < 112) above -= stride;
      while (below < c + stride * 125 && ink[below + 2] < 112) below += stride;
      const t = below === above ? 0 : (c - above) / (below - above);
      for (let k = 0; k < 3; k++) rgba[i * 4 + k] = Math.round(ink[above + k] * (1 - t) + ink[below + k] * t);
    }
  }
  await sharp(rgba, { raw: { width, height, channels: 4 } })
    .webp({ lossless: true })
    .toFile(join(root, "ink", name + "-breeze.webp"));
}
Promise.all(Object.keys(shapes).map(prepare)).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
