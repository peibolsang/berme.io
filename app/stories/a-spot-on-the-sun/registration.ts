import { line, sheet, type Camera, type Edition, type Grid, type MeshEdition, type Point, type PrintMatch, type Row, type Segment } from "@/components/illustrated-story/printRegistration";

// Landmarks measured on the two editions, in thousandths of the uncropped print.
// Each row follows the same physical edge on the outgoing and incoming prints.
// These numbers also select the pigment and paper treatments in the shader.
const trace = 0, rows = 1, fold = 2, gap = 3, rays = 4;

// Each band has two edges; the gap to the next band is a separate piece of paper.
function rules(centres: Row[], halfWidths: number[]): Grid {
  return centres.flatMap((row, i) => [-1, 0, 1].map(side =>
    row.map(([x, y]) => [x, y + side * halfWidths[i]] as Point),
  ));
}

function tableRules(ys: number[], xs: number[]): Grid {
  return rules(ys.map(y => xs.map(x => [x, y])), ys.map(() => 2));
}

const orbit: Row = [[350,807],[380,712],[430,635],[500,534],[570,438],[650,333],[730,243],[810,158],[890,89],[952,59]];
const tallOrbit: Row = [[38,927],[95,887],[180,836],[270,790],[400,722],[520,657],[640,601],[760,552],[870,516],[959,506]];
const quadrant: Row = [[421,894],[439,679],[467,556],[500,459],[546,366],[608,265],[681,172],[771,93],[875,34],[966,4]];
const tallQuadrant: Row = [[57,964],[86,870],[135,788],[206,706],[295,633],[404,569],[541,514],[691,479],[847,459],[969,452]];

function engravedArc(curve: Row, aspect: number, width: number): Grid {
  return [-1, 0, 1, 3].map(offset => curve.map(([x, y], i) => {
    const before = curve[Math.max(0, i - 1)];
    const after = curve[Math.min(curve.length - 1, i + 1)];
    const dx = (after[0] - before[0]) * aspect, dy = after[1] - before[1];
    const distance = Math.hypot(dx, dy);
    return [x - dy / distance * width * offset / aspect, y + dx / distance * width * offset] as Point;
  }));
}

function circleEdge(centre: Point, radius: Point): Row {
  return quadrant.map((_, i) => {
    const angle = Math.PI * (1 + .5 * i / (quadrant.length - 1));
    return [centre[0] + radius[0] * Math.cos(angle), centre[1] + radius[1] * Math.sin(angle)];
  });
}

// Preserve both tips and the hinge, including the paper visible between them.
function wedge(upper: Point, lower: Point, hinge: Point, halfWidth: number): Grid {
  return sheet(line(upper, [hinge[0], hinge[1] - halfWidth]), line(lower, [hinge[0], hinge[1] + halfWidth]));
}

function edition(from: Grid, to: Grid, camera: Camera): MeshEdition {
  return { from, to, camera };
}

function markPair(from: Segment, to: Segment, camera: Camera): Edition {
  return { marks: { from, to }, camera };
}

const ellipse: Row = [[409,679],[428,604],[479,496],[529,419],[593,339],[682,262],[757,215],[822,186],[872,175],[913,175]];
const tallEllipse: Row = [[181,826],[202,785],[243,743],[305,697],[396,644],[476,612],[552,586],[619,569],[686,559],[718,557]];
const wideRules = rules([
  [[487,334],[695,287],[944,218]], [[468,433],[689,381],[946,326]],
  [[457,522],[682,484],[942,435]], [[462,618],[676,577],[935,538]],
  [[450,708],[669,677],[921,635]],
], [11,21,9,13,9]);
const tallRules = rules([
  [[239,644],[543,613],[919,577]], [[224,697],[536,672],[922,641]],
  [[218,753],[528,731],[919,700]], [[207,810],[521,790],[911,764]],
  [[200,862],[515,841],[899,816]],
], [8,15,7,9,7]);

export const matches: PrintMatch[] = [
  {
    name: "telescope-to-sighting-arm", material: trace,
    wide: edition(engravedArc(line([738,430],[920,289]), 1.5, 14), engravedArc(line([532,362],[1000,636]), 1.5, 12), [.74,.40,.25]),
    tall: edition(engravedArc(line([643,689],[893,620]), 2/3, 8), engravedArc(line([276,632],[1000,817]), 2/3, 9), [.58,.70,.2]),
  },
  {
    name: "quadrant-to-circle", material: trace,
    wide: edition(engravedArc(quadrant, 1.5, 9), engravedArc(circleEdge([673,481],[243,364]), 1.5, 2), [.62,.40,.29]),
    tall: edition(engravedArc(tallQuadrant, 2/3, 7), engravedArc(circleEdge([491,724],[295,194]), 2/3, 2), [.48,.67,.23]),
  },
  {
    name: "ellipse-to-tables", material: trace,
    wide: edition(engravedArc(ellipse, 1.5, 3), engravedArc(orbit, 1.5, 3), [.65,.40,.28]),
    tall: edition(engravedArc(tallEllipse, 2/3, 2), engravedArc(tallOrbit, 2/3, 2), [.50,.72,.24]),
  },
  {
    name: "tables-to-notice", material: rows,
    wide: edition(tableRules([161,299,458,597,767], [637,786,966]), wideRules, [.75,.45,.48]),
    tall: edition(tableRules([574,646,751,832,915], [455,686,933]), tallRules, [.60,.74,.36]),
  },
  {
    name: "notice-to-projection", material: fold,
    wide: edition(sheet([[428,177],[699,85],[1020,-106]], [[314,959],[665,838],[1020,660]]),
      sheet([[375,-24],[723,-24],[1020,-24]], [[374,944],[723,944],[1020,944]]), [.68,.50,.23]),
    tall: edition(sheet([[171,552],[549,501],[1012,407]], [[10,996],[498,934],[1012,838]]),
      sheet([[3,453],[498,453],[999,453]], [[3,967],[498,967],[999,967]]), [.51,.72,.18]),
  },
  {
    name: "marks-to-dividers", material: gap,
    wide: markPair([[742,492],[774,496]], [[442,760],[469,466]], [.61,.57,.22]),
    tall: markPair([[474,712],[522,713]], [[253,794],[297,624]], [.43,.71,.18]),
  },
  {
    name: "dividers-to-sight-lines", material: rays,
    wide: edition(wedge([469,466],[442,760],[748,662],8), wedge([575,662],[670,764],[799,284],1), [.70,.55,.18]),
    tall: edition(wedge([297,624],[253,794],[740,734],5), wedge([396,781],[540,848],[723,511],1), [.52,.71,.16]),
  },
];
