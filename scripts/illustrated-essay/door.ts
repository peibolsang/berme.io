// node --import tsx scripts/illustrated-essay/door.ts
// The leaf and its round handle form a single silhouette up to the open room.
// Store its outer edge at each native scanline, including the angled foot.
import sharp from "sharp";
import { join } from "node:path";
import { registerForeground } from "./register-foreground";

const root = join(
  process.cwd(),
  "public/illustrations/after-the-engineer-leaves",
);

async function build(portrait: boolean) {
  const name = portrait ? "carry-on-portrait" : "carry-on";
  const [w, h] = portrait ? [450, 800] : [800, 450];
  const { data: rgb, info } = await sharp(join(root, name + ".webp"))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const door = portrait
    ? '<path d="M0 0H93L114 19V503L0 626Z"/><ellipse cx="118" cy="297.5" rx="8.6" ry="12.2"/>'
    : '<rect width="369.7" height="450"/><ellipse cx="373.8" cy="277" rx="9" ry="13"/>';
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    info.width +
    '" height="' +
    info.height +
    '" viewBox="0 0 ' +
    w +
    " " +
    h +
    '"><rect width="100%" height="100%" fill="black"/><g fill="white">' +
    door +
    "</g></svg>";
  const coarse = await sharp(Buffer.from(svg))
    .greyscale()
    .removeAlpha()
    .raw()
    .toBuffer();
  const matte = await registerForeground(
    rgb,
    coarse,
    info.width,
    info.height,
    3.2,
  );
  const bytes = Buffer.alloc(info.height * 3);
  for (let y = 0; y < info.height; y++) {
    // Summing antialiased coverage locates a subpixel boundary.
    let width = 0;
    for (let x = 0; x < info.width; x++)
      width += matte[y * info.width + x] / 255;
    const edge = Math.round((width / info.width) * 65535);
    bytes[3 * y] = edge >> 8;
    bytes[3 * y + 1] = edge & 255;
  }
  await sharp(bytes, { raw: { width: 1, height: info.height, channels: 3 } })
    .png()
    .toFile(join(root, "ink", name + "-door-edge.png"));
}

Promise.all([build(false), build(true)]).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
