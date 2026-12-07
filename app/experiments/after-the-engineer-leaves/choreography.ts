import { between, type Shot } from "./gestures";

export type Rect = readonly [number, number, number, number];
export type Layer = { box: number[]; ground: number[]; ink: number[]; hold?: number[] };
export type Props = { sheet?: Layer & { pins: number[][] }; grip?: Layer; graphite?: number[] };

type Pins = readonly (readonly number[])[];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mean = (p: Pins, k: number) => p.reduce((sum, point) => sum + point[k], 0) / p.length;

function viewportPoints(pins: Pins, shot: Shot, crop: Rect) {
  return pins.map(([x, y]) => [(x / shot.width - crop[0]) / crop[2], (y / shot.height - crop[1]) / crop[3]]);
}

function paperPins(shot: Shot) {
  if (shot.index === 1) {
    return shot.portrait
      ? [
          [10, 73],
          [439, 73],
          [439, 744],
          [10, 744],
        ]
      : [
          [77, 49],
          [718, 49],
          [718, 420],
          [77, 420],
        ];
  }
  // The workshop note slips behind the top sheet in the open satchel.
  if (shot.index === 6) return shot.portrait
    ? [[74,617],[114,610],[121,638],[80,645]]
    : [[383,283],[418,281],[423,307],[389,309]];
  return shot.props?.sheet?.pins;
}

// Reduce both dimensions before changing sides. Each face opens only as far as its own printed size.
export function passPaper(a: Shot, b: Shot, ra: Rect, rb: Rect, t: number) {
  const pinsA = paperPins(a),
    pinsB = paperPins(b);
  if (!pinsA || !pinsB) return;
  const from = viewportPoints(pinsA, a, ra),
    to = viewportPoints(pinsB, b, rb);
  const uv = (points: Pins, shot: Shot) => points.flatMap(([x, y]) => [x / shot.width, y / shot.height]);
  if (a.index === 3) {
    // The top sheet slips off its pile and comes to rest under the pencil.
    // Only the free corners lift, by a few millimetres. It stays on the desk.
    const slide = between(t, 0.06, 0.91);
    const current = from.flatMap(([x, y], i) => [
      mix(x, to[i][0], slide),
      mix(y, to[i][1], slide) - (i < 2 ? 0.009 : 0.003) * Math.sin(Math.PI * slide),
    ]);
    return { current, from: uv(pinsA, a), to: uv(pinsB, b) };
  }
  const ax = mean(from, 0),
    ay = mean(from, 1),
    bx = mean(to, 0),
    by = mean(to, 1);
  const travel = between(t, 0.045, 0.95),
    lift = Math.sin(Math.PI * travel);
  const x = mix(ax, bx, travel) + (a.index === 5 ? 0.041 : 0) * lift,
    y = mix(ay, by, travel) - lift * (a.index === 5 ? 0.066 : 0.062);
  const extent = (p: Pins, k: number) => Math.max(...p.map((v) => v[k])) - Math.min(...p.map((v) => v[k]));
  const sx = 0.86 * Math.min(1, extent(to, 0) / extent(from, 0));
  const sy =
    (a.index === 5 ? 0.79 : 0.45) * Math.min(1, extent(to, 1) / extent(from, 1));
  const turn = between(t, 0.035, 0.43),
    open = between(t, 0.42, 0.94);
  const current = from.flatMap(([fx, fy], i) => {
    const rx = (fx - ax) * sx,
      ry = (fy - ay) * sy - rx * 0.09;
    return [
      x + mix(mix(fx - ax, rx, turn), to[i][0] - bx, open),
      y + mix(mix(fy - ay, ry, turn), to[i][1] - by, open) - (a.index === 5 ? .041 * open * (1 - between(t, .73, .98)) : 0),
    ];
  });
  return { current, from: uv(pinsA, a), to: uv(pinsB, b) };
}
