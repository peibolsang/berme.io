// Register only the exposed wood, graphite and short cast shadow. The grip
// occludes the middle of the pencil and stays on the unbroken colour plate.
import sharp from "sharp";
import { join } from "node:path";
import { deskPencilPrints } from "../../app/experiments/after-the-engineer-leaves/shared-desk";

const root = join(
  process.cwd(),
  "public/illustrations/after-the-engineer-leaves",
);
const tracings = [
  {
    cap: "M196 174L207 151 272 56Q277 48 286 56L294 63Q298 68 291 76L240 146Z",
    nib: "M55 396L70 368 81 346 118 286Q131 295 149 280L109 344 96 361 76 377Z",
    shadow: "M57 396L125 349 157 367 89 389Z",
    corner: [79, 321],
    pivot: 180,
  },
  {
    cap: "M199 149L270 38Q276 29 285 36L295 44Q299 48 293 55L241 132Z",
    nib: "M44 394L59 363 71 343 104 281Q119 290 132 275L122 295 87 354 65 372Z",
    shadow: "M46 394L124 336 170 355 79 389Z",
    corner: [104, 315],
    pivot: 153,
  },
];

async function separate(index: number) {
  const name = index ? "choice-portrait" : "choice";
  const { data, info } = await sharp(join(root, name + ".webp"))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const proofWidth = index ? 450 : 800,
    proofHeight = index ? 800 : 450;
  const [x0, y0, w, h] = deskPencilPrints[index].box;
  const sx = info.width / proofWidth,
    sy = info.height / proofHeight;
  const width = Math.round(w * sx),
    height = Math.round(h * sy);
  const trace = tracings[index];
  const mask = async (path: string, stroke: number) =>
    sharp(
      Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 350 450" preserveAspectRatio="none"><rect width="350" height="450"/><path d="${path}" fill="white" stroke="white" stroke-width="${stroke}" stroke-linejoin="round"/></svg>`,
      ),
    )
      .removeAlpha()
      .greyscale()
      .raw()
      .toBuffer();
  const [pen, shadow] = await Promise.all([
    mask(trace.cap + " " + trace.nib, 3.5),
    mask(trace.shadow, 11),
  ]);
  const atlas = Buffer.alloc(width * height * 6);
  const [cx, cy] = trace.corner;
  const paperEdge = (x: number) => cy + (x - cx) * (x < cx ? -0.075 : 0.53);
  const clamp = (n: number) => Math.max(0, Math.min(1, n));
  const sample = (x: number, y: number) =>
    3 *
    (Math.floor((y0 + (y * h) / 450) * sy) * info.width +
      Math.floor((x0 + (x * w) / 350) * sx));
  for (let i = 0; i < pen.length; i++) {
    const x = (((i % width) + 0.5) * 350) / width,
      y = ((Math.floor(i / width) + 0.5) * 450) / height;
    const source = sample(x, y),
      cap = y < 225;
    const stock = sample(170 + (x % 16), 425 + (y % 9));
    const cloth = sample(x - 33, Math.min(y, trace.pivot - 40));
    const wood = sample(12 + (x % 9), index ? 307 + (y % 6) : 310 + (y % 5));
    // At the shadow use the stock actually visible in the print. A traced
    // straight edge would expose a sliver of charcoal inside the moving shade.
    const stockSeen = clamp((data[source] - 142) / 42);
    const page = pen[i] ? clamp(0.5 + (y - paperEdge(x)) / 2.4) : stockSeen;
    let pigment = 0,
      ground = 0;
    for (let c = 0; c < 3; c++) {
      const blank = cap
        ? data[cloth + c]
        : data[wood + c] + page * (data[stock + c] - data[wood + c]);
      atlas[3 * i + c] = Math.round(blank);
      pigment += data[source + c];
      ground += blank;
    }
    const maps = 3 * (width * height + i);
    atlas[maps] = pen[i];
    const onStock = clamp((y - paperEdge(x) - 2) / 3);
    atlas[maps + 1] = Math.round(
      shadow[i] *
        onStock *
        Math.min(0.22, clamp(1 - pigment / Math.max(ground, 1))) *
        (1 - pen[i] / 255),
    );
    atlas[maps + 2] = Math.round(shadow[i] * stockSeen);
  }
  await sharp(atlas, { raw: { width, height: height * 2, channels: 3 } })
    .webp({ lossless: true })
    .toFile(join(root, "ink", name + "-pencil.webp"));
}
Promise.all([separate(0), separate(1)]).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
