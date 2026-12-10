import { createMatchedPrintFilm } from "@/components/illustrated-story/matchedPrintFilm";
import { between } from "@/components/illustrated-story/progress";
import type { StoryFilm } from "@/components/illustrated-story/useReaderFilm";
import { matches } from "./registration";
import { travelerPose, walkerAt } from "./walk";

export const scenes = [
  {
    art: "tent", id: "studio", label: "The studio",
    description: "A round amber sun hangs above a blue tent. Three small birds bank in the daylight sky. At night, ink stars appear. A small figure casts a short shadow in the lit doorway. The tent’s shadow stretches across the ground.",
    text: "Technology is changing the way we work.",
  },
  {
    art: "canopy", id: "the-turn", label: "About the writing",
    description: "The amber sun shines through the white doorway. The figure casts a short shadow across the sill. The blue canopy throws a longer shadow across the bare floor.",
    text: "I make sense of technological change in software. When our tools help us do more, I’m interested in what we choose to build and how we bring taste, judgment, and care to that work.",
  },
  {
    art: "walkway", id: "selected-writing", label: "Stories",
    description: "Beyond the doorway, birds glide above a twisting blue walkway by day. Ink stars mark the night sky. The figure stands on the near edge of the walkway. The sun hangs inside the loop. Two graphite lines extend left from the counterweight and fade into the sky.",
    text: "I used to keep my ideas in a notebook. These days, it’s often easier to try one out than to put it into words. Once we’ve seen what’s possible, how do we decide what deserves our time?",
  },
] as const;

type Theme = "light" | "dark";
export const walkwayPositionX = .715;

function edition(theme: Theme) {
  return scenes.map(({ art }) => {
    const base = `/illustrations/studio-wall/${theme}-${art}`;
    const plate = `/illustrations/studio-wall/prints/${theme}-${art}`;
    return {
      image: { src: art === "walkway" ? plate + ".svg" : base + ".webp", positionX: art === "tent" ? undefined : walkwayPositionX },
      portrait: { src: art === "tent" ? base + "-portrait.webp" : plate + "-portrait.svg" },
    };
  });
}
export const prints = { light: edition("light"), dark: edition("dark") };

const day = createMatchedPrintFilm(prints.light, matches);
const night = createMatchedPrintFilm(prints.dark, matches);
type Print = Awaited<ReturnType<typeof day.loadShot>>;
type WallShot = { index: number; portrait: boolean; light: Print; dark: Print };
type Projection = NonNullable<ReturnType<StoryFilm<WallShot>["createProjection"]>>;

export const film: StoryFilm<WallShot> = {
  ...day,
  async loadShot(index, portrait) {
    const [light, dark] = await Promise.all([day.loadShot(index, portrait), night.loadShot(index, portrait)]);
    return { index, portrait, light, dark };
  },
  createProjection(canvas) {
    const projection = day.createProjection(canvas);
    if (!projection) return null;
    const gl = canvas.getContext("webgl")!;
    const wall = canvas.parentElement;
    const marks = wall?.querySelector<HTMLElement>("[data-walker]");
    const exposure = getComputedStyle(canvas);
    const paintPrint = projection.paint;
    let shade = Number(exposure.getPropertyValue("--studio-night"));
    let frame: Parameters<Projection["paint"]> | undefined;
    let held = false;
    let raf = 0;

    // Both editions use one camera and one WebGL context. Only the brief
    // change of light needs a second pass over the same registered print.
    function expose() {
      if (!frame) return;
      const [view, from, to, ...timing] = frame;
      if (shade === 0 || shade === 1) {
        const edition = shade === 1 ? "dark" : "light";
        paintPrint(view, from[edition], to[edition], ...timing);
        return;
      }
      paintPrint(view, from.light, to.light, ...timing);
      gl.enable(gl.BLEND);
      gl.blendColor(0, 0, 0, shade);
      gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
      paintPrint(view, from.dark, to.dark, ...timing);
      gl.disable(gl.BLEND);
    }

    // The scroll renderer sleeps at a held print. Wake just its exposure
    // until the CSS transition reaches the currently selected edition.
    function relight() {
      raf = 0;
      if (held) return;
      const next = Number(exposure.getPropertyValue("--studio-night"));
      if (next !== shade) {
        shade = next;
        expose();
      }
      if (shade !== Number(document.documentElement.dataset.theme === "dark")) {
        raf = requestAnimationFrame(relight);
      }
    }
    function wakeExposure() {
      if (!raf) raf = requestAnimationFrame(relight);
    }
    const observer = new MutationObserver(wakeExposure);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    wakeExposure();

    return {
      maxSize: projection.maxSize,
      paint(...args) {
        const [, from, , join, , , gesture] = args;
        // At rest the poster is this exact frame. Let the browser composite
        // its paper layers without asking WebGL to redraw the whole viewport.
        const resting = join === 0 && gesture === 1;
        if (held !== resting) {
          held = resting;
          wall?.toggleAttribute("data-held-print", resting);
          if (!resting) {
            shade = Number(exposure.getPropertyValue("--studio-night"));
            wakeExposure();
          }
        }
        if (resting) return;
        frame = args;
        expose();
        const travel = between(join, 0, 1);
        const [x, y] = walkerAt(from.portrait, from.index, join);
        const { cell, facing } = travelerPose(from.index, travel, gesture);
        marks?.style.setProperty("--feet-x", x + "%");
        marks?.style.setProperty("--feet-y", y + "%");
        marks?.style.setProperty("--through-door", String(from.index === 0 ? travel : 1));
        const throughLight = from.index === 1 ? travel : Number(from.index === 2);
        marks?.style.setProperty("--through-light", String(throughLight));
        marks?.style.setProperty("--pose-x", (cell * 100 / 9) + "%");
        marks?.style.setProperty("--facing", String(facing));
      },
      forget(shot) {
        projection.forget?.(shot.light);
        projection.forget?.(shot.dark);
      },
      dispose() {
        observer.disconnect();
        cancelAnimationFrame(raf);
        wall?.removeAttribute("data-held-print");
        projection.dispose();
      },
    };
  },
};
