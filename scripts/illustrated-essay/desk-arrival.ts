// Split the two existing printed poses and their chairs from the fixed studio.
// Run with node --import tsx scripts/illustrated-essay/desk-arrival.ts.
import sharp from "sharp";
import objects from "../../app/experiments/after-the-engineer-leaves/objects.json";
import { join } from "node:path";
import { deskStage } from "../../app/experiments/after-the-engineer-leaves/desk-arrival";
import { registerForeground } from "./register-foreground";

const root = join(
  process.cwd(),
  "public/illustrations/after-the-engineer-leaves",
);
const tracings = [
  {
    resting: `M25 350 Q19 305 14 267 Q10 246 34 243 L83 241 97 221 Q101 216 113 214 L154 209 162 202 Q151 205 138 188 Q131 168 146 155 L163 147 Q179 113 212 121 Q238 123 248 146 Q257 158 254 176 L247 174 Q258 179 270 194 L305 278 314 297 318 324 310 344 Q292 348 275 340 L196 340 164 335 166 351 Q164 361 156 350 Q147 360 135 349 L118 339 Q89 355 51 350Z`,
    aperture:
      "M226 221L239 209 247 202 255 220 270 237 274 279 266 281 250 257Z",
    pointing: `M16 347L3 266Q1 246 21 244L29 244Q28 225 44 216L66 202 74 190Q50 196 45 178Q39 159 56 143Q61 112 90 106Q118 98 137 123Q147 133 141 148L137 164 134 184 125 199 111 200 116 214Q136 219 141 239L143 253Q161 251 164 275L169 322 203 329Q215 330 223 342L239 359Q236 363 228 357L216 349Q209 360 202 354Q193 356 185 351L167 342 118 347Q72 350 57 344L45 340 45 347Z`,
    man: `M188 334Q187 323 186 318Q181 308 187 299L204 222Q208 199 221 193L268 176Q268 164 270 145Q273 119 296 111Q323 103 339 126Q352 144 341 164L327 183 362 197Q373 202 381 231L405 291Q410 318 398 338L375 342 320 341 307 346 293 346 278 345 271 339 251 355 262 334 254 338 230 341 220 337 204 336Z`,
    nib: "M251 355L254 347 265 329 270 330 260 346Z",
    pencils:
      "M5 334L10 332 21 363 17 365Z M20 333L26 334 24 365 20 365Z M31 333L37 333 31 365 26 365Z",
  },
  {
    resting: `M28 658L17 570Q10 549 33 546L88 545 103 525Q110 517 149 515L164 508Q148 510 142 492Q135 469 155 457L166 448Q178 421 205 423Q235 422 250 448Q260 460 256 480L249 474Q266 488 279 508L313 593 324 621 325 638 316 651Q300 654 279 645L205 645 170 638 172 659Q173 667 165 661Q153 668 144 661L122 648Q86 665 54 658Z`,
    aperture:
      "M225 528L242 513 249 509 262 530 278 546 280 592 272 591 253 560Z",
    pointing: `M15 650L5 574Q1 551 22 546L33 542Q37 535 55 525L69 513 74 506Q54 511 43 493Q31 475 49 455Q55 428 78 422Q107 415 127 435Q145 448 132 469L130 488 125 503 111 510 107 511 115 523Q133 531 143 553L147 555Q161 558 163 578L165 631 204 642Q213 646 221 654L236 671Q234 676 227 669L215 661Q209 674 201 667Q191 673 181 664L161 651 108 657Q74 663 56 656L45 652Z`,
    man: `M224 647L222 626 221 607 221 572Q222 534 237 524L270 508 274 500Q266 481 267 460Q269 438 296 430Q321 425 340 445Q356 461 340 488L326 505 368 510Q386 514 397 546L405 559Q426 561 438 570L446 584 436 644 425 644 415 650 388 650 331 651 308 651 296 654 282 650 274 644 245 663 259 640 249 645 231 647Z`,
    nib: "M245 663L249 653 259 637 264 638 255 654Z",
    pencils:
      "M9 646L14 644 25 677 21 679Z M31 644L37 645 32 678 27 679Z M40 651L46 650 38 679 34 679Z",
  },
];

async function separate(portrait: boolean) {
  const idx = Number(portrait),
    spec = tracings[idx],
    stage = deskStage[idx];
  const W = portrait ? 450 : 800,
    H = portrait ? 800 : 450,
    edition = portrait ? "-portrait" : "";
  const plates = await Promise.all(
    ["effort", "choice"].map((id) =>
      sharp(join(root, id + edition + ".webp"))
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true }),
    ),
  );
  const { width, height } = plates[0].info,
    sx = width / W,
    sy = height / H;
  const [ox, oy, bw, bh] = stage.box;
  const x0 = Math.round(ox * sx),
    y0 = Math.round(oy * sy),
    w = Math.round(bw * sx),
    h = Math.round(bh * sy);
  const mask = async (path: string, subtract = "") =>
    sharp(
      Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${ox} ${oy} ${bw} ${bh}" preserveAspectRatio="none"><rect x="${ox}" y="${oy}" width="${bw}" height="${bh}"/><path fill="white" d="${path}"/><path fill="black" d="${subtract}"/></svg>`,
      ),
    )
      .removeAlpha()
      .greyscale()
      .raw()
      .toBuffer();
  const crops = await Promise.all(
    plates.map((p) =>
      sharp(p.data, { raw: p.info })
        .extract({ left: x0, top: y0, width: w, height: h })
        .raw()
        .toBuffer(),
    ),
  );
  const fine = async (rgb: Buffer, path: string, holes = "") =>
    registerForeground(rgb, await mask(path, holes), w, h, 5.4);
  const [rest, point, man, nib, pencils] = await Promise.all([
    fine(crops[0], spec.resting, spec.aperture),
    fine(crops[1], spec.pointing),
    fine(crops[1], spec.man),
    mask(spec.nib),
    mask(spec.pencils),
  ]);
  for (let i = 0; i < man.length; i++) {
    man[i] = Math.max(man[i], nib[i]);
    // The tips in the pencil cup stand in front of the passing chair.
    rest[i] = Math.round(rest[i] * (1 - pencils[i] / 255));
    point[i] = Math.round(point[i] * (1 - pencils[i] / 255));
    // Her pointing fingers lie in front of the lower edge of his waistcoat.
    man[i] = Math.min(man[i], 255 - point[i]);
  }
  const both = Buffer.from(point.map((v, i) => Math.max(v, man[i])));
  const empty = await sharp(
    join(root, "ink", "studio-bare" + edition + ".webp"),
  )
    .removeAlpha()
    .raw()
    .toBuffer();
  const cuff = await sharp(join(root, "ink", "desk-cuff.webp"))
    .removeAlpha()
    .raw()
    .toBuffer();
  for (const [side, name] of (["effort", "choice"] as const).entries()) {
    const out = Buffer.alloc(w * h * 12);
    const paintedWoman = side ? point : rest;
    const table = portrait ? 644.4 : 337.6;
    const subject = side ? both : rest;
    const pins = objects[`${name}${edition}` as const].sheet.pins;
    const page = await mask("M" + pins.map((p) => p.join(" ")).join("L") + "Z");
    const pageEdge = await sharp(page, {
      raw: { width: w, height: h, channels: 1 },
    })
      .blur(1.7)
      .linear(5, 0)
      .greyscale()
      .raw()
      .toBuffer();
    const support = Buffer.from(subject);
    // Use real empty-set paint across the vacated silhouette. Extend the
    // repair into clean paper grain, so no outline remains at the old seat.
    const soft = await sharp(support, {
      raw: { width: w, height: h, channels: 1 },
    })
      .blur(8)
      .linear(5, 0)
      .greyscale()
      .raw()
      .toBuffer();
    const tight = await sharp(support, {
      raw: { width: w, height: h, channels: 1 },
    })
      .blur(1.7)
      .linear(4, 0)
      .greyscale()
      .raw()
      .toBuffer();
    for (let i = 0; i < w * h; i++) {
      const x = ox + (((i % w) + 0.5) * bw) / w,
        y = oy + ((Math.floor(i / w) + 0.5) * bh) / h;
      const underLeaf =
        side && x > (portrait ? 300 : 309) && y > (portrait ? 659 : 352)
          ? 0
          : pageEdge[i];
      const leftStack =
        !side && y > table + 3 && x > 82 && x < (portrait ? 275 : 270);
      const repair = leftStack
        ? 1
        : Math.max(y < table ? soft[i] : tight[i], underLeaf) / 255;
      const donorX = portrait ? 432 + (x % 14) : 447 + (x % 24);
      const donorY = table + 2 + (y % 3);
      const wood =
        3 * (Math.floor(donorY * sy) * width + Math.floor(donorX * sx));
      for (let c = 0; c < 3; c++) {
        const donor =
          y < table || (!side && x > 82)
            ? empty[3 * i + c]
            : plates[side].data[wood + c];
        out[4 * i + c] = Math.round(
          crops[side][3 * i + c] * (1 - repair) + donor * repair,
        );
      }
      out[4 * i + 3] = 255;
      const m = 4 * (w * h + i);
      out[m] = paintedWoman[i];
      out[m + 1] = side ? man[i] : 0;
      out[m + 2] = 0;
      out[m + 3] = 128 + Math.round((127 * pencils[i]) / 255);
      const fix = 4 * (2 * w * h + i);
      // Complete the portion of the chair originally hidden by the pencil cup.
      // The cup stays at the front of the set when the chair rolls away.
      const chairLeft = portrait
        ? side
          ? 5 + (y - 565) * 0.135
          : 17 + (y - 567) * 0.143
        : side
          ? 3 + (y - 262) * 0.145
          : 14 + (y - 262) * 0.149;
      const chairFoot = portrait ? (side ? 648 : 654) : side ? 345 : 347;
      if (
        y > table - 12 &&
        y < chairFoot &&
        x > chairLeft &&
        x < 49 &&
        (pencils[i] || paintedWoman[i] < 240)
      ) {
        const tx = side ? (portrait ? 17 : 12) : 25,
          ty = portrait ? 573 : 263;
        const colour =
          3 *
          (Math.floor((ty + (y % 8)) * sy) * width +
            Math.floor((tx + (x % 6)) * sx));
        for (let c = 0; c < 3; c++)
          out[fix + c] = plates[side].data[colour + c];
        out[fix + 3] = 255;
        out[m] = 255;
      }
      // Restore the far sleeve where her hand had covered it in the wide
      // print. Its painted silhouette ends at the rear edge of the tabletop.
      if (side && !portrait && x >= 177 && x < 247 && y > 285 && y < table) {
        const sample =
          3 * (Math.floor((y - 278) * 3) * 228 + Math.floor((x - 177) * 3));
        const left = 184.2 + (table - y) * 0.157;
        const alpha = Math.max(0, Math.min(1, (x - left) * 1.5));
        const seam = Math.min(1, (y - 285) / 12, (247 - x) / 6);
        for (let c = 0; c < 3; c++) out[fix + c] = cuff[sample + c];
        out[fix + 3] = Math.round(255 * seam);
        out[m + 1] = Math.round(out[m + 1] * (1 - seam) + 255 * alpha * seam);
      }
    }
    await sharp(out, { raw: { width: w, height: h * 3, channels: 4 } })
      .webp({ lossless: true })
      .toFile(join(root, "ink", name + edition + "-arrival.webp"));
  }
}
Promise.all([separate(false), separate(true)]).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
