import { sheet, type Camera, type Grid, type MeshEdition, type PrintMatch, type Row } from "@/components/illustrated-story/printRegistration";

// Each pair traces the same material on either side of the turn, on a 1000 × 1000 page.
// The phone paintings have their own landmarks because they were composed separately.
function band(path: Row, radius: number): Grid {
  return sheet(path.map(([x, y]) => [x, y - radius]), path.map(([x, y]) => [x, y + radius]));
}

function edition(from: Grid, to: Grid, camera: Camera): MeshEdition {
  return { from, to, camera };
}

// On the approach to the piano, carry whole planes of paper with the lid.
// The hinge and keyboard each have a height, so the two keyboards meet in the move.
function pianoFrame(left: number, tip: number, right: number, heights: number[]): Grid {
  return heights.map(y => [[left, y], [tip, y], [right, y]]);
}

const bass = sheet(
  [[420,421],[453,370],[481,353],[554,313],[650,349],[792,340],[947,342]],
  [[420,448],[453,452],[481,452],[554,444],[650,450],[792,440],[947,382]],
);
const felt = sheet(
  [[429,548],[450,500],[470,474],[540,452],[653,438],[837,417],[998,394]],
  [[429,565],[450,569],[470,568],[540,562],[653,550],[837,535],[998,513]],
);
const tallBass = sheet(
  [[143,688],[200,664],[325,632],[423,656],[650,646],[795,650],[937,645]],
  [[143,715],[200,713],[325,723],[423,724],[650,711],[795,698],[937,671]],
);
const tallFelt = sheet(
  [[163,701],[184,682],[212,664],[287,646],[472,641],[665,637],[950,629]],
  [[163,714],[184,714],[212,716],[287,715],[472,709],[665,702],[950,690]],
);

const trace = 0, gather = 5;

export const matches: PrintMatch[] = [
  {
    name: "distant-lid-to-open-piano", material: trace,
    wide: edition(
      pianoFrame(403, 502, 515, [122, 227, 257]),
      pianoFrame(486, 889, 925, [119, 510, 571]), [.65,.35,.34],
    ),
    tall: edition(
      pianoFrame(287, 402, 420, [529, 580, 595]),
      pianoFrame(234, 746, 810, [476, 703, 743]), [.51,.62,.27],
    ),
  },
  {
    name: "melody-to-cup-rim", material: trace,
    wide: edition(
      band([[651,491],[695,482],[741,446],[778,419],[815,424],[859,400]], 3),
      band([[565,465],[581,449],[603,443],[629,441],[656,444],[681,458]], 3), [.68,.46,.39],
    ),
    tall: edition(
      band([[445,691],[515,684],[568,663],[610,650],[667,651],[712,637]], 2),
      band([[335,677],[358,669],[393,660],[426,660],[474,664],[506,677]], 2), [.53,.67,.29],
    ),
  },
  {
    name: "key-ring-to-chair-back", material: trace,
    wide: edition(
      band([[822,590],[828,578],[845,570],[861,573],[870,590]], 3),
      band([[665,598],[676,584],[704,571],[740,566],[766,569]], 4), [.76,.59,.45],
    ),
    tall: edition(
      band([[699,765],[710,755],[737,748],[763,752],[775,766]], 2),
      band([[492,808],[510,790],[550,781],[601,775],[647,779]], 3), [.60,.77,.36],
    ),
  },
  {
    name: "bass-wash-to-felt-damper", material: gather,
    wide: edition(bass, felt, [.69,.47,.30]),
    tall: edition(tallBass, tallFelt, [.52,.68,.23]),
  },
  {
    name: "piano-string-to-hall", material: trace,
    wide: edition(
      band([[315,695],[485,656],[639,623],[799,590],[973,553]], 2),
      band([[271,480],[440,482],[585,483],[752,482],[974,478]], 2), [.60,.56,.18],
    ),
    tall: edition(
      band([[67,778],[274,762],[496,746],[702,731],[901,717]], 2),
      band([[32,727],[223,727],[478,726],[717,725],[949,726]], 2), [.52,.73,.16],
    ),
  },
];
