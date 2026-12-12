import type { Point } from "@/components/illustrated-story/printRegistration";
import type { printId, scenes } from "./scenes";

type PrintId = ReturnType<typeof printId>;

// The two visits to the bend share one camera. These are object-position
// fractions, used by the poster, the native movie and the projection.
const riverView = [[.66, .48], [.52, .81]] as const;
const focus: Record<PrintId, readonly [Point, Point]> = {
  cover: [[.86, .52], [.59, .94]],
  bend: riverView,
  drawing: [[.72, .4], [.51, .77]],
  loaves: [[.79, .45], [.51, .72]],
  queue: [[.86, .16], [.53, .73]],
  council: [[.79, .46], [.51, .76]],
  timber: [[.8, .45], [.5, .76]],
  bridge: riverView,
  water: [[.69, .48], [.53, .77]],
  cart: [[.8, .47], [.51, .77]],
};

export function printFocus(id: PrintId, portrait: boolean) {
  return focus[id][portrait ? 1 : 0];
}

// Endpoints on the uncropped prints, in thousandths. Each edition has its
// own blocking. The two numbers after the marks are the peak lens scales.
export type Mark = readonly [number, number, number, number];
export type Match = readonly [from: Mark, to: Mark, nearZoom: number, farZoom: number];
type Cut = { wide: Match; tall: Match };
type Scene = (typeof scenes)[number]["id"];

const bell = [667, 495, 920, 495] as const;
const tallBell = [433, 716, 889, 716] as const;
const plank = [672, 411, 829, 251] as const;
const tallPlank = [451, 733, 716, 639] as const;
const bucket = [579, 506, 612, 513] as const;
const tallBucket = [374, 744, 429, 743] as const;

export const cuts = {
  // Look up through the bell, out over the river.
  cover: {
    wide: [bell, [479, 476, 600, 476], 5.4, 1.45],
    tall: [tallBell, [324, 706, 561, 706], 5.8, 1.38],
  },
  // Follow the vermilion cap from the hillside onto the table.
  bend: {
    wide: [[774, 491, 803, 488], [453, 225, 654, 137], 6.7, 1.07],
    tall: [[660, 741, 698, 738], [127, 603, 483, 564], 6.8, 1.08],
  },
  // The pencilled deck becomes the port oar.
  drawing: {
    wide: [[504, 446, 813, 384], [476, 524, 685, 407], 1.38, 1.76],
    tall: [[168, 722, 743, 689], [167, 730, 526, 664], 1.25, 1.8],
  },
  // Stay with the blue hull as the camera draws back to the queue.
  loaves: {
    wide: [[590, 557, 855, 333], [737, 183, 858, 104], 1.16, 2.43],
    tall: [[371, 742, 866, 617], [598, 581, 822, 535], 1.05, 2.31],
  },
  // Sunlit boards at the landing open out into the folded plan.
  queue: {
    wide: [[498, 354, 617, 278], [589, 658, 765, 604], 2.45, 1.58],
    tall: [[190, 683, 380, 640], [314, 815, 590, 780], 2.48, 1.62],
  },
  council: {
    wide: [[609, 642, 727, 607], plank, 2.48, 1.57],
    tall: [[360, 793, 563, 780], tallPlank, 2.54, 1.53],
  },
  // The same timber turns into the span between the two familiar banks.
  timber: {
    wide: [plank, [601, 406, 779, 612], 1.54, 1.41],
    tall: [tallPlank, [340, 682, 690, 797], 1.52, 1.26],
  },
  // Keep the bakery chimney in sight as we return to the bell.
  bridge: {
    wide: [[635, 300, 667, 300], [506, 531, 538, 531], 1.48, 1.55],
    tall: [[411, 629, 483, 629], [220, 749, 293, 749], 1.55, 1.84],
  },
  summer: {
    wide: [bell, bucket, 1.06, 3.96],
    tall: [tallBell, tallBucket, 1.08, 3.76],
  },
  // The pail he carried is now the middle one on the borrowed cart.
  water: {
    wide: [bucket, [577, 374, 626, 369], 2.4, 1.58],
    tall: [tallBucket, [292, 694, 374, 692], 2.17, 1.48],
  },
} as const satisfies Record<Exclude<Scene, "cart">, Cut>;
