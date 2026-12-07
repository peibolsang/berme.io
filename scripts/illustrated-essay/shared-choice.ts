// Separate the chosen sheet at native print resolution. The moving page runs
// underneath the real pointing finger, pencil and neighbouring stack.
import sharp from "sharp";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const root = join(process.cwd(), "public/illustrations/after-the-engineer-leaves");
const registry = join(process.cwd(), "app/experiments/after-the-engineer-leaves/objects.json");
const editions = [
  {
    name: "choice",
    w: 800,
    h: 450,
    pins: [
      [174, 349],
      [256, 340],
      [316, 373],
      [223, 384],
    ],
    hold: "M172 335H229L235 355Q241 365 229 357L216 351Q204 361 190 356Z M249 355L260 335H297V348L264 346Z M309 353L326 351V383H315L307 372Z",
    wood: 478,
    paper: [234, 370],
  },
  {
    name: "choice-portrait",
    w: 450,
    h: 800,
    pins: [
      [143, 657],
      [255, 646],
      [323, 683],
      [209, 697],
    ],
    hold: "M149 640H221L236 665Q243 675 230 671L216 661Q203 673 183 667Z M244 664L254 641H292V650L260 648Z M311 671L335 668V702H315L306 685Z M130 671L175 679L207 697L204 709H130Z",
    wood: 77,
    paper: [238, 683],
  },
];

async function prepare(spec: (typeof editions)[number]) {
  const { name, w, h, pins } = spec;
  const { data, info } = await sharp(join(root, name + ".webp"))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const sx = info.width / w,
    sy = info.height / h;
  const x0 = Math.floor((Math.min(...pins.map((p) => p[0])) - 6) * sx),
    y0 = Math.floor((Math.min(...pins.map((p) => p[1])) - 6) * sy);
  const W = Math.ceil((Math.max(...pins.map((p) => p[0])) + 6) * sx) - x0,
    H = Math.ceil((Math.max(...pins.map((p) => p[1])) + 6) * sy) - y0;
  const mask = async (d: string) =>
    sharp(
      Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${info.width}" height="${info.height}" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="white"/></svg>`,
      ),
    )
      .extract({ left: x0, top: y0, width: W, height: H })
      .extractChannel(3)
      .raw()
      .toBuffer();
  const shape = await mask("M" + pins.map((p) => p.join(" ")).join("L") + "Z");
  const hold = await mask(spec.hold);
  const atlas = Buffer.alloc(W * H * 3 * 4);
  const pixel = (x: number, y: number) => 3 * (Math.floor(y) * info.width + Math.floor(x));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        start = i * 4,
        stride = W * H * 4,
        c = pixel(x + x0, y + y0);
      const donor = pixel(spec.wood * sx + (x % 23), y + y0);
      const stock = pixel(spec.paper[0] * sx + (x % 13), spec.paper[1] * sy + (y % 6));
      // Keep fine ink and the circle intact. Restore the paper beneath just the traced occluders.
      for (let k = 0; k < 3; k++) {
        atlas[start + k] = data[donor + k];
        atlas[stride + start + k] = Math.round(
          data[c + k] + ((data[stock + k] - data[c + k]) * hold[i]) / 255,
        );
        atlas[2 * stride + start + k] = data[c + k];
      }
      atlas[start + 3] = Math.round(shape[i] * (1 - hold[i] / 255));
      atlas[stride + start + 3] = shape[i];
      atlas[stride * 2 + start + 3] = hold[i];
    }
  await sharp(atlas, { raw: { width: W, height: H * 3, channels: 4 } })
    .webp({ lossless: true })
    .toFile(join(root, "ink", name + "-objects.webp"));
  return {
    sheet: {
      box: [x0 / sx, y0 / sy, W / sx, H / sy],
      pins,
      ground: [0, 0, 1, 1 / 3],
      ink: [0, 1 / 3, 1, 1 / 3],
      hold: [0, 2 / 3, 1, 1 / 3],
    },
  };
}
async function run() {
  const original = await readFile(registry, "utf8");
  const entries = Object.fromEntries(
    await Promise.all(editions.map(async (spec) => [spec.name, await prepare(spec)])),
  );
  const entryText = Object.entries(entries)
    .map(([name, value]) => '  "' + name + '": ' + JSON.stringify(value))
    .join(",\n");
  // Keep the existing hand registration legible when regenerating these two entries.
  const before = original.replace(/,\n  "choice": [\s\S]*?\n}\s*$/, "\n}").trimEnd();
  await writeFile(registry, before.slice(0, -1).trimEnd() + ",\n" + entryText + "\n}\n");
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
