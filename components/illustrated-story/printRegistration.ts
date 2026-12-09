// Coordinates are thousandths of the uncropped painting. Corresponding points
// on the two editions describe the physical mark carried through a turn.
export type Point = readonly [number, number];
export type Row = readonly Point[];
export type Grid = readonly Row[];
export type Camera = [number, number, number];
/** The same point of interest in a wide shot and its painted close-up. */
export type PushIn = {
  from: Point;
  to: Point;
  magnification: number;
  /** Ground line on each plate, in the same thousandths as the landmarks. */
  horizon?: readonly [number, number];
};
export type MeshEdition = { from: Grid; to: Grid; camera: Camera | PushIn };
export type Segment = readonly [Point, Point];
export type Edition = MeshEdition
  | { marks: { from: Segment; to: Segment }; camera: Camera }
  | { opening: readonly [Point, Point, Point, Point]; camera: PushIn };
export type PrintMatch = { name: string; material: number; wide: Edition; tall: Edition; layered?: boolean };

function interpolate(a: Point, b: Point, fraction: number): Point {
  return [a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction];
}

export function sheet(top: Row, bottom: Row): Grid {
  return [0, .25, .5, .75, 1].map(v => top.map((p, i) => interpolate(p, bottom[i], v)));
}

export function line(start: Point, end: Point): Row {
  return [0, .25, .5, .75, 1].map(t => interpolate(start, end, t));
}

type Vertex = { a: Point; b: Point; u: number; v: number; focus: number };

// Extend each guide out to the paper edges. Corner registration keeps the
// frame covered while the grain beside a moving object follows its contour.
function lattice(a: Grid, b: Grid, bleed: number, layered: boolean): Vertex[][] {
  const rows = a.map((row, j) => {
    const v = j / (a.length - 1);
    const inner: Vertex[] = row.map((point, i) => ({
      a: point, b: b[j][i], u: i / (row.length - 1), v, focus: 1,
    }));
    if (layered) return inner;
    function margin(point: Vertex, x: number): Vertex {
      return { ...point, a: [x, point.a[1]], b: [x, point.b[1]], focus: 0 };
    }
    return [margin(inner[0], -bleed), ...inner, margin(inner[inner.length - 1], 1000 + bleed)];
  });
  function edge(row: Vertex[], y: number) {
    return row.map((point): Vertex => ({
      ...point, a: [point.a[0], y], b: [point.b[0], y], focus: 0,
    }));
  }
  return layered ? rows : [edge(rows[0], -bleed), ...rows, edge(rows[rows.length - 1], 1000 + bleed)];
}

function mixVertex(a: Vertex, b: Vertex, t: number): Vertex {
  return {
    a: interpolate(a.a, b.a, t), b: interpolate(a.b, b.b, t),
    u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t,
    focus: a.focus + (b.focus - a.focus) * t,
  };
}

export function registration({ from, to }: MeshEdition, bleed: number, layered = false): Float32Array {
  const grid = lattice(from, to, bleed, layered);
  const vertices: number[] = [];
  function emit({ a, b, u, v, focus }: Vertex) {
    vertices.push(a[0]/1000, a[1]/1000, b[0]/1000, b[1]/1000, u, v, focus);
  }
  // Subdivide the four-sided patches before drawing them. This preserves
  // perspective across a crease and keeps the printed grain continuous.
  const across = 5, down = 4;
  for (let j = 0; j < grid.length - 1; j++) {
    for (let i = 0; i < grid[j].length - 1; i++) {
      for (let y = 0; y < down; y++) {
        const l0 = mixVertex(grid[j][i], grid[j+1][i], y/down);
        const r0 = mixVertex(grid[j][i+1], grid[j+1][i+1], y/down);
        const l1 = mixVertex(grid[j][i], grid[j+1][i], (y+1)/down);
        const r1 = mixVertex(grid[j][i+1], grid[j+1][i+1], (y+1)/down);
        for (let x = 0; x < across; x++) {
          const nw = mixVertex(l0,r0,x/across), ne = mixVertex(l0,r0,(x+1)/across);
          const sw = mixVertex(l1,r1,x/across), se = mixVertex(l1,r1,(x+1)/across);
          emit(nw); emit(ne); emit(sw); emit(sw); emit(ne); emit(se);
        }
      }
    }
  }
  return new Float32Array(vertices);
}
