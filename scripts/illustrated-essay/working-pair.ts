// Cut the people and their work surface out of the original colour separations.
// Everything outside this silhouette, including the foreground chair and doorway,
// stays in the fixed architectural print. Coordinates refer to the untrimmed proofs.
import sharp from "sharp";

type Cut = { figures: string; furniture: string };
const deskPortrait: Cut = {
  figures: `
    M230 177Q226 162 240 162Q245 153 256 156Q268 157 274 166L272 175 269 183 263 191 270 194 277 222Q281 230 276 236L256 237 253 247 262 288 248 298 244 340 251 351 254 358 241 357 231 349 232 338 231 307 216 329 208 341 218 350 217 356 205 354 192 347 195 336 200 327 197 327 193 283 183 272 184 261 197 235 194 235 211 198 220 191 237 185 242 182Q233 188 230 177Z
    M322 163Q317 154 326 153Q334 146 341 151Q356 148 355 171L362 175 382 181Q394 187 405 215L403 227 399 234 369 238 397 250 402 263 394 279 375 290 367 336 355 336 355 345 343 350 325 350 327 346 342 335 339 330 346 288 330 320 321 327 311 308 308 276 335 252 347 244 347 235 324 236 309 236 306 239Q297 241 301 230L305 221 302 214 304 213 310 221 317 199 322 187 335 181 329 178 324 169Z`,
  furniture: `
    M176 213L217 212 214 218 181 219 187 255 183 266ZM179 273L257 275 254 280 195 281 181 346 176 346 187 280 179 280Z
    M260 252L270 252 245 335 240 335ZM280 252L290 252 264 350 255 350ZM281 252L290 252 319 345 310 345ZM245 312L307 312 309 318 244 320Z
    M391 211L430 211 421 244 412 242 420 217 392 217ZM333 275L407 274 406 281 397 281 395 331 390 332 391 281 346 281 344 335 339 335 339 280Z
    M204 243L269 236 324 230 449 234 451 235 451 254 205 253Z`,
};
const deskWide: Cut = {
  figures: `
    M528 168Q524 154 536 157Q540 147 550 146Q563 143 578 157L576 166 573 175 567 178 575 183 582 213Q587 230 578 233L555 235 550 245 563 290 544 300 543 343 550 354 557 365 542 362 530 354 531 341 529 309 514 333 503 347 509 355 516 361 508 361 496 357 487 349 492 337 497 334 494 332 489 283 478 278 477 269 490 230 488 230 505 194 514 183 541 175 541 172Q532 177 528 168Z
    M636 156Q632 147 640 146Q651 132 663 141Q677 141 672 160L679 163 706 170Q718 179 732 210L732 220 725 228 688 235 722 248 725 263 710 279 697 285 685 339 674 339 674 350 657 355 638 355 643 350 657 340 652 338 663 298 647 322 631 331 620 307 617 279 648 251 659 242 659 231 631 234 618 234Q609 235 611 222L615 215 613 209 615 208 621 216 632 182 641 171 650 166 643 166 638 157Z`,
  furniture: `
    M470 209L516 208 513 215 477 216 486 263 480 264ZM469 273L559 273 557 280 488 280 475 350 470 350 481 280 469 280Z
    M563 252L575 252 544 343 539 343ZM584 252L595 252 570 354 558 354ZM588 251L599 251 631 349 619 349ZM554 314L617 313 620 321 551 322Z
    M719 204L761 202 753 234 746 231 753 209 719 212ZM658 272L748 271 745 280 735 279 731 344 725 345 728 280 679 280 675 346 670 348 672 280Z
    M501 242L580 229 625 227 747 224 800 228 802 251 501 250Z`,
};
const easelPortrait: Cut = {
  figures: `
    M316 465Q311 452 321 446Q333 435 348 447L359 451Q361 459 350 461L349 471 343 485 337 485 344 495 354 506 363 497 359 491 360 488 374 494 381 499 385 501 380 505 377 513 369 518 352 530 330 548 316 549 312 543 301 552 268 552 270 530 279 505 287 488 304 473 319 467Z
    M266 574L317 574 325 598 324 613 326 657Q334 663 343 666L348 672Q339 677 306 671L306 661 302 658 300 613 289 581 279 609 268 631 264 648 266 652 274 656Q282 657 283 663Q270 667 246 662L245 656 247 650 244 648 250 619Z`,
  furniture: `
    M319 569L328 569 375 691 365 692ZM319 578L327 579 330 652 322 651Z
    M58 563L120 556 173 553 219 552 248 546 249 533 257 529 254 517 256 516 259 529 261 514 264 513 262 528 270 509 272 509 267 530 270 532 267 548 283 545 324 546 329 550 352 550 354 556 385 562 385 573 62 574Z`,
};
const easelWide: Cut = {
  figures: `
    M670 151Q662 136 675 129Q683 121 700 131L714 138Q712 149 703 148L702 156 696 168 690 171 697 178 706 190 718 181 714 177 715 175 727 180 735 184 740 187 736 190 733 196 722 202 695 222 677 230 667 229 661 222 653 234 621 234 622 215 634 186 644 169 660 159 673 154Z
    M608 261L654 261 668 287 666 322 669 351 672 353 678 360 687 361Q692 361 693 367Q680 374 646 368L645 363 646 354 645 348 642 322 642 300 645 292 632 278 624 299 614 322 609 349 611 354 616 359 624 360Q628 360 629 365Q617 369 586 363L586 358 588 351 587 348 593 311 602 286Z`,
  furniture: `
    M666 256L676 256 726 376 716 378ZM669 265L675 263 679 335 671 335Z
    M419 251L476 245 535 242 565 239 604 242 608 238 608 215 612 216 608 202 610 201 615 215 617 199 619 198 617 215 624 195 626 195 621 216 624 216 623 233 638 231 676 231 682 234 709 234 711 242 731 249 728 262 419 261Z`,
};

// Snap a hand tracing to its printed edge. Confident samples on either side provide
// local colour labels for hair, cuffs and the narrow gaps between chair legs.
function registerEdges(mask: Buffer, rgb: Buffer, empty: Buffer, w: number, h: number) {
  const size = w * h;
  const depth = new Uint8Array(size);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x,
        inside = mask[i] >= 128;
      depth[i] = [i - 1, i + 1, i - w, i + w].some((k) => mask[k] >= 128 !== inside) ? 0 : 20;
    }
  for (let i = w + 1; i < size - w; i++) depth[i] = Math.min(depth[i], depth[i - 1] + 1, depth[i - w] + 1);
  for (let i = size - w - 1; i >= w; i--) depth[i] = Math.min(depth[i], depth[i + 1] + 1, depth[i + w] + 1);
  const alpha = Buffer.from(mask);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x,
        k = i * 3;
      if (depth[i] >= 7) continue;
      let fore = Infinity,
        back = Infinity;
      for (let yy = Math.max(0, y - 12); yy <= Math.min(h - 1, y + 12); yy++) {
        for (let xx = Math.max(0, x - 12); xx <= Math.min(w - 1, x + 12); xx++) {
          const j = yy * w + xx,
            n = 3 * j,
            space = (xx - x) ** 2 + (yy - y) ** 2;
          if (depth[j] < 2 || space > 144) continue;
          const colour =
            (rgb[k] - rgb[n]) ** 2 + (rgb[k + 1] - rgb[n + 1]) ** 2 + (rgb[k + 2] - rgb[n + 2]) ** 2;
          const cost = colour + space * 1.6 + Math.max(0, 5 - depth[j]) ** 2 * 88;
          if (mask[j] >= 128) fore = Math.min(fore, cost);
          else back = Math.min(back, cost);
        }
      }
      // The retouched plate gives us actual background colours where the outline
      // touches a window, or the inside of a dark hair bun encloses a tiny gap.
      let clean = Infinity;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const n = (i + dy * w + dx) * 3;
          clean = Math.min(
            clean,
            (rgb[k] - empty[n]) ** 2 + (rgb[k + 1] - empty[n + 1]) ** 2 + (rgb[k + 2] - empty[n + 2]) ** 2,
          );
        }
      back = Math.min(back, 25 + clean * 1.35);
      if (!Number.isFinite(fore + back)) continue;
      const bias = ((2 * mask[i]) / 255 - 1) * Math.min(140, 12 + depth[i] * 18);
      const matte = Math.max(0, Math.min(1, 0.5 + (back - fore + bias) / (100 + Math.min(fore, back) * 0.6)));
      alpha[i] = Math.round(255 * matte);
    }
  return alpha;
}

// Signed distance lets the projected outline move between the two silhouettes
// without lowering the opacity of a sleeve, face, or table leg.
export function signedContour(alpha: Buffer, width: number, height: number) {
  const d = new Float32Array(alpha.length);
  d.fill(32);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = y * width + x,
        inside = alpha[i] >= 128;
      if (
        (x && alpha[i - 1] >= 128 !== inside) ||
        (x + 1 < width && alpha[i + 1] >= 128 !== inside) ||
        (y && alpha[i - width] >= 128 !== inside) ||
        (y + 1 < height && alpha[i + width] >= 128 !== inside)
      )
        d[i] = Math.abs(alpha[i] / 255 - 0.5);
    }
  for (const step of [1, -1]) {
    const start = step === 1 ? 0 : d.length - 1,
      end = step === 1 ? d.length : -1;
    for (let i = start; i !== end; i += step) {
      const row = i - step * width,
        prev = i - step;
      const inRow = row >= 0 && row < d.length;
      const hasPrev = Math.floor(prev / width) === Math.floor(i / width);
      const hasNext = Math.floor((i + step) / width) === Math.floor(i / width);
      if (hasPrev) d[i] = Math.min(d[i], d[prev] + 1);
      if (inRow)
        d[i] = Math.min(
          d[i],
          d[row] + 1,
          hasPrev ? d[row - step] + Math.SQRT2 : 32,
          hasNext ? d[row + step] + Math.SQRT2 : 32,
        );
    }
  }
  return Buffer.from(
    d.map((value, i) => 128 + (alpha[i] >= 128 ? 1 : -1) * Math.min(127, Math.round(value * 4))),
  );
}

export async function workingPair(
  portrait: boolean,
  source: boolean,
  width: number,
  height: number,
  print: string,
) {
  const { figures, furniture } = portrait
    ? source
      ? easelPortrait
      : deskPortrait
    : source
      ? easelWide
      : deskWide;
  const render = (paths: string) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"
    viewBox="0 0 ${portrait ? "450 800" : "800 450"}">
    <rect width="100%" height="100%" fill="black"/>
    <path fill="white" d="${paths}"/></svg>`;
    return sharp(Buffer.from(svg)).removeAlpha().greyscale().raw().toBuffer();
  };
  const cleanPrint = print.replace(/([^/]+)\.webp$/, "ink/$1-studio.webp");
  const read = (file: string) =>
    sharp(file).resize(width, height, { fit: "fill" }).removeAlpha().raw().toBuffer();
  const [mask, desk, rgb, empty] = await Promise.all([
    render(figures),
    render(furniture),
    read(print),
    read(cleanPrint),
  ]);
  const alpha = registerEdges(mask, rgb, empty, width, height);
  const surface = portrait ? (source ? 571 : 252) : source ? 258 : 250;
  for (let i = 0; i < alpha.length; i++) {
    // At this height the furniture consists only of dark trestles and chair rails.
    // The painted floor remains visible through the gaps between them.
    const k = i * 3;
    const value = 0.29 * rgb[k] + 0.58 * rgb[k + 1] + 0.13 * rgb[k + 2];
    const wood = i / width < surface ? 1 : Math.max(0, Math.min(1, (152 - value) / 30));
    alpha[i] = Math.max(alpha[i], Math.round(desk[i] * wood));
  }
  return alpha;
}
