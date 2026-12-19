import type { FilmShot, StoryFilm } from "@/components/illustrated-story/useReaderFilm";
import { between } from "@/components/illustrated-story/progress";
import { scenes } from "./scenes";

type Shot = FilmShot & { print: HTMLImageElement };
export const portraitQuery = "(max-aspect-ratio: 4/5)";

// The next wash starts at the detail that carries the action forward.
// Coordinates on the wide and tall drawings, in fractions of the painted sheet.
const marks = {
  nail:     [.60, .75, .28, .84],
  hill:     [.27, .78, .39, .82],
  halfway:  [.77, .55, .71, .72],
  rhythm:   [.20, .81, .23, .85],
  pause:    [.04, .84, .06, .81],
  question: [.75, .45, .60, .64],
  together: [.17, .70, .18, .74],
  ewe:      [.67, .69, .60, .84],
} as const;

// At rest the reader plays the actual twelve ink impressions at six per
// second. Only the transition between two prints needs the canvas.
export const brigadeFilm: StoryFilm<Shot> = {
  nativeHolds: true,
  portraitQuery,
  turnMs: 1800,
  connections: scenes.slice(1).map((scene, i) => `${scenes[i].id}-to-${scene.id}`),
  async loadShot(index, portrait) {
    const print = new Image();
    print.decoding = "async";
    print.src = scenes[index][portrait ? "portrait" : "image"].src;
    await print.decode();
    return { index, portrait, print };
  },
  createProjection(canvas) {
    const context = canvas.getContext("2d");
    if (!context) return null;
    return {
      maxSize: [2048, 2048],
      paint(_view, from, to, join) {
        const { width, height } = canvas;
        const id = scenes[to.index].id;
        if (join === 0 || from === to || id === "cover") {
          context.drawImage(from.print, 0, 0, width, height);
          return;
        }
        context.drawImage(to.print, 0, 0, width, height);
        if (join === 1) return;

        // A reversible, feathered reveal keeps both paintings in register.
        // No camera movement, even when the figures change places on the steps.
        const mark = marks[id];
        const offset = to.portrait ? 2 : 0;
        const x = mark[offset] * width;
        const y = mark[offset + 1] * height;
        const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
        const wash = context.createRadialGradient(x, y, 0, x, y, reach);
        const t = between(join, 0, 1);
        const edge = 2 * t - .5;
        wash.addColorStop(0, `rgba(0,0,0,${Math.min(1, edge + .5)})`);
        if (edge > .5) wash.addColorStop(edge - .5, "black");
        if (edge < .5) wash.addColorStop(edge + .5, "transparent");
        wash.addColorStop(1, `rgba(0,0,0,${Math.max(0, edge - .5)})`);
        context.globalCompositeOperation = "destination-in";
        context.fillStyle = wash;
        context.fillRect(0, 0, width, height);
        context.globalCompositeOperation = "destination-over";
        context.drawImage(from.print, 0, 0, width, height);
        context.globalCompositeOperation = "source-over";
      },
      dispose() {
        context.clearRect(0, 0, canvas.width, canvas.height);
      },
    };
  },
};
