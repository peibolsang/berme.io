import propsRegistration from "./objects.json";
import type { Props } from "./choreography";
import registration from "./ink-registration.json";
import type { Artwork } from "./essay";
import { breezeCuts, type BreezeCut } from "./breeze";

type Detail = { box: number[]; pivot: number[] };
const propsByName: Record<string, Props> = propsRegistration;
const details: Record<string, Detail> = registration;
export type Shot = {
  index: number;
  portrait: boolean;
  width: number;
  height: number;
  print: HTMLImageElement;
  exposure?: HTMLImageElement;
  ink?: HTMLImageElement;
  objects?: HTMLImageElement;
  props?: Props;
  studio?: HTMLImageElement;
  arrival?: HTMLImageElement;
  pencil?: HTMLImageElement;
  writer?: HTMLImageElement;
  doorEdge?: HTMLImageElement;
  tabletop?: HTMLImageElement;
  hands?: HTMLImageElement;
  detail?: Detail;
  breeze?: { plate: HTMLImageElement; cut: BreezeCut };
};

export const clamp = (n: number) => Math.min(1, Math.max(0, n));
export function between(t: number, start: number, end: number) {
  const x = clamp((t - start) / (end - start));
  return x * x * (3 - 2 * x);
}

async function decode(url: string) {
  const image = new Image();
  image.decoding = "async";
  image.src = url;
  await image.decode();
  return image;
}

// The adjusted prints retain the object separations of their original artwork
// wherever those objects are still in register. The new shared desk has its own cuts.
const basePrint: Record<Artwork, string> = {
  threshold: "threshold",
  pattern: "promise",
  beside: "beside",
  effort: "effort",
  choice: "choice",
  waiting: "second-shop",
  satchel: "empty-chair",
  "carry-on": "carry-on",
};

export async function loadShot(id: Artwork, index: number, portrait: boolean): Promise<Shot> {
  const root = "/illustrations/after-the-engineer-leaves";
  const edition = portrait ? "-portrait" : "";
  const name = id + edition,
    base = basePrint[id] + edition;
  const detail = id === "threshold" || id === "carry-on" ? details[base] : undefined,
    props = propsByName[base];
  const ink = (key: string, file: string) => decode(`${root}/ink/${key}-${file}`);
  const desk = id === "effort" || id === "choice";
  const arch = id === "choice" || id === "waiting";
  const finalPair = index >= 6;
  const cut = id === "pattern" ? breezeCuts[name] : undefined;
  const [print, exposure, detailInk, tabletop, hands, objects, studio, breezePlate, pencil, doorEdge, writer, arrival] = await Promise.all([
    decode(`${root}/${name}.webp`),
    arch ? ink(name, "arch-plate.webp") : finalPair ? ink(name, "graphite-register.png") : undefined,
    desk && !portrait ? decode(root + "/ink/studio-margin.webp") : id === "pattern"
      ? ink(name, "leaf.webp")
      : id === "waiting"
        ? ink(base, "arch-profile.png")
        : detail
          ? ink(base, "detail.webp")
          : undefined,
    id === "pattern" ? ink(base, "table.webp") : undefined,
    id === "pattern" ? ink(base, "hands.png") : undefined,
    props ? ink(base, "objects.webp") : undefined,
    finalPair ? ink(name, "studio.webp") : undefined,
    cut ? ink(name, "breeze.webp") : undefined,
    id === "choice" ? ink(name, "pencil.webp") : undefined,
    id === "carry-on" ? ink(name, "door-edge.png") : undefined,
    id === "threshold" ? ink(name, "writer.webp") : undefined,
    desk ? ink(name, "arrival.webp") : undefined,
  ]);
  return {
    index,
    portrait,
    width: portrait ? 450 : 800,
    height: portrait ? 800 : 450,
    print,
    exposure,
    ink: detailInk,
    tabletop,
    arrival,
    pencil,
    writer,
    doorEdge,
    studio,
    objects,
    props,
    hands,
    detail,
    breeze: breezePlate && cut ? { plate: breezePlate, cut } : undefined,
  };
}
