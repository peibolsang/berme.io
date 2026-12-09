import { between } from "@/components/illustrated-story/progress";
import type { Point } from "@/components/illustrated-story/printRegistration";
import { matches } from "./registration";
import { insideTentX } from "./portraitDoor";

// Sole contacts in the tent entrance, on the lit sill, and on the near lip of the walkway.
const wide: readonly Point[] = [[740,643], [651,693], [766,589]];
const tall: readonly Point[] = [[747,766], [insideTentX(603),824], [737,801]];

// Two standing impressions (profile, front), then eight impressions of a
// stride. The held shot's gesture falls from one to zero before the lens moves.
export function travelerPose(scene: number, travel: number, gesture: number) {
  const arrival = scene === 1 ? -1 : 1;
  if (scene === 2 || (travel === 0 && gesture > .76)) return { cell: 0, facing: arrival };
  if (travel === 0 && gesture > .24) return { cell: 1, facing: 1 };
  const steps = (scene === 0 ? 3 : 2) * 8;
  const step = Math.round(travel * steps);
  const cell = step === 0 || step === steps ? 0 : 2 + (step + 1) % 8;
  return { cell, facing: -arrival };
}

export function walkerAt(portrait: boolean, scene: number, join = 0): Point {
  const feet = portrait ? tall : wide;
  const start = feet[scene];
  const travel = between(join, 0, 1);
  if (scene === feet.length - 1 || travel === 0) return [start[0]/10, start[1]/10];
  const end = feet[scene + 1];
  const { from, to, magnification } = matches[scene][portrait ? "tall" : "wide"].camera;
  if (scene === 1) {
    // Walk the near face in the distant painting's coordinates. Project the
    // sole through the inverse of throughLight's lens so its contact stays
    // registered while the jambs move past and the walkway changes scale.
    const depth = between(join, 0, .89);
    const initialScale = portrait ? .31 : .43;
    const farScale = initialScale + (1 - initialScale) * depth;
    const bend: Point = portrait ? [700,856] : [690,773];
    const projectStep = (axis: 0 | 1) => {
      const nearAim = from[axis], farAim = to[axis];
      const aim = nearAim + (farAim - nearAim) * depth;
      const side = Math.sign(start[axis] - nearAim);
      const nearSpan = side < 0 ? nearAim : 1000 - nearAim;
      const farSpan = side < 0 ? farAim : 1000 - farAim;
      const u = Math.abs(start[axis] - nearAim) / nearSpan;
      const firstStep = farAim + side * farSpan * u / (u + (1 - u) * initialScale * farSpan / nearSpan);
      const left = 1 - travel;
      const step = left * left * firstStep + 2 * left * travel * bend[axis] + travel * travel * end[axis];
      const span = step < farAim ? aim : 1000 - aim;
      const extent = step < farAim ? farAim : 1000 - farAim;
      const v = Math.abs(step - farAim) / extent;
      const k = farScale * extent / span;
      return (aim + Math.sign(step - farAim) * span * v * k / (1 - v + v * k)) / 10;
    };
    return [projectStep(0), projectStep(1)];
  }
  const scale = magnification ** travel;
  // Interpolate the steps on the floor, then project through the same lens
  // as the painting. A screen-space walk would slide across the opening.
  const projected = (axis: 0 | 1) => {
    const aim = from[axis] * (1 - travel) + to[axis] * travel;
    const step = (start[axis] - from[axis]) * (1 - travel) + (end[axis] - to[axis]) * travel / magnification;
    return (aim + scale * step) / 10;
  };
  return [projected(0), projected(1)];
}
