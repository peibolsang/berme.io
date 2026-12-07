// Coordinates on the two printing proofs. Each pair marks an actual seam or edge in the artwork.
export type Point = readonly [number, number];
export type Edge = readonly [Point, Point];
export type Cue = {
  edge: Edge;
  outline: string;
  tilt: number;
};

const cue = (a: Point, b: Point, outline: string, tilt = 0): Cue => ({ edge: [a, b], outline, tilt });

export function directions(vertical: boolean) {
  const door = vertical
    ? cue([293, 651], [422, 677], "M293 678V503Q293 441 350 423Q392 415 422 450V680Z", -0.35)
    : cue([620, 320], [775, 333], "M620 330V124Q620 66 678 36Q736 9 775 66V336Z", -0.35);
  const window = vertical
    ? cue([32, 164], [316, 35], "M-12 -10H327V139L3 296Z", 0.27)
    : cue([23, 171], [345, 12], "M-8 -8H346V186L0 335Z", 0.27);
  const letter = vertical
    ? cue([54, 349], [129, 361], "M28 306L98 315 153 403 67 397 74 359Z", 0.36)
    : cue([68, 350], [129, 356], "M38 306L102 314 152 392 73 386 80 358Z", 0.36);
  const invoice = vertical
    ? cue(
        [36, 500],
        [424, 506],
        "M47 80Q49 73 66 79L406 76Q421 71 421 93L432 712Q434 735 417 738L38 740Q21 744 19 726Z",
        0.02,
      )
    : cue(
        [91, 230],
        [696, 230],
        "M109 73Q110 50 135 54L643 57Q664 42 669 70L715 391Q716 409 687 406L94 412Q72 415 82 386Z",
        0.02,
      );
  const slip = vertical
    ? cue([238, 298], [350, 269], "M193 246L299 217 353 269 238 299Z", -0.38)
    : cue([494, 241], [646, 201], "M429 177L570 145 646 201 494 242Z", -0.38);
  const pile = vertical
    ? cue([169, 655], [266, 682], "M151 635L238 652 269 683 194 681Z", 0.31)
    : cue([149, 352], [254, 379], "M145 331L222 347 258 380 186 373Z", 0.31);
  const evening = vertical
    ? cue([33, 475], [418, 475], "M39 0H411V483H38Z", -0.15)
    : cue([319, 276], [749, 276], "M321 0H750V276H320Z", -0.15);
  const shop = vertical
    ? cue([108, 127], [183, 99], "M82 100Q120 44 179 28L229 81V251H80Z", 0.23)
    : cue([234, 132], [406, 67], "M232 64Q241 31 293 1Q369 3 406 74V232H232Z", 0.23);
  const folded = vertical
    ? cue([239, 224], [259, 233], "M238 210L273 218 259 234 231 225Z", -0.2)
    : cue([521, 215], [549, 228], "M529 198L563 208 550 228 516 217Z", -0.2);
  const pocket = vertical
    ? cue([74, 617], [114, 610], "M74 617L114 610 121 638 80 645Z", 0.12)
    : cue([383, 283], [418, 281], "M383 283L418 281 423 307 389 309Z", 0.12);
  const graphite = vertical
    ? cue([360, 490], [381, 501], "M358 489L383 500 382 503 357 491Z", -0.45)
    : cue([716, 176], [738, 186], "M715 174L740 185 739 189 714 178Z", -0.45);
  const signature = vertical
    ? cue([299, 212], [313, 238], "M297 210L302 210 316 241 312 241Z", 0.45)
    : cue([612, 210], [628, 235], "M610 208L614 208 630 237 626 237Z", 0.45);
  return [
    { enter: door, leave: door },
    { enter: window, leave: letter },
    { enter: invoice, leave: invoice },
    { enter: slip, leave: slip },
    { enter: pile, leave: evening },
    { enter: shop, leave: folded },
    { enter: pocket, leave: graphite },
    { enter: signature, leave: signature },
  ];
}

export const connections = [
  "doorjamb-to-crease",
  "pattern-to-letter",
  "letter-to-stack",
  "one-sheet-from-the-stack",
  "window-to-workshop",
  "note-to-satchel",
  "pencil-to-pencil",
];
