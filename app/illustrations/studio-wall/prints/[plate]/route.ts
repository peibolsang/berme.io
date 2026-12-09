import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { doorFold } from "@/app/_studio-wall/portraitDoor";

// Each finished plate is shared by the scroll film and its static poster.
export const dynamic = "force-static";
export const dynamicParams = false;
const plates = ["light", "dark"].flatMap(theme =>
  ["canopy-portrait", "walkway", "walkway-portrait"].map(art => `${theme}-${art}.svg`));

export function generateStaticParams() {
  return plates.map(plate => ({ plate }));
}

function doorway() {
  const { width, seam, foldedSeam } = doorFold;
  // Two adjoining windows onto the same watercolor keep its outer edges intact.
  const panel = (x: number, panelWidth: number, sourceX: number, sourceWidth: number) =>
    `<svg x="${x}" width="${panelWidth}" height="1024" viewBox="${sourceX} 0 ${sourceWidth} 1024" preserveAspectRatio="none"><use href="#painting"/></svg>`;
  return panel(0, foldedSeam, 0, seam) + panel(foldedSeam, width - foldedSeam, seam, width - seam);
}

function graphiteLines(portrait: boolean, dark: boolean) {
  // The right ends meet the two drybrush marks already on the counterweight.
  // Each pencil stroke loses both pressure and pigment toward the writing.
  const strokes = portrait
    ? [[39, 700, 432, 616.4, 1.8], [123, 687, 432, 622, 1.9]]
    : [[605, 321, 1415, 150.7, 3.4], [771, 296, 1415, 161.3, 3.6]];
  const ink = dark ? "#818695" : "#4b4b4d";
  return strokes.map(([left, y, right, tipY, weight], i) => `
    <linearGradient id="stroke${i}" gradientUnits="userSpaceOnUse" x1="${left}" x2="${right}" y1="0" y2="0">
      <stop stop-color="${ink}" stop-opacity="0"/>
      <stop offset="${portrait ? ".32" : ".07"}" stop-color="${ink}" stop-opacity="0"/>
      <stop offset="${portrait ? ".49" : ".24"}" stop-color="${ink}" stop-opacity=".06"/>
      <stop offset=".72" stop-color="${ink}" stop-opacity=".59"/>
      <stop offset="1" stop-color="${ink}" stop-opacity=".96"/>
    </linearGradient>
    <path d="M${left} ${y} L${right} ${tipY - weight / 2} V${tipY + weight / 2} Z" fill="url(#stroke${i})"/>`).join("");
}

export async function GET(_request: Request, { params }: { params: Promise<{ plate: string }> }) {
  const { plate } = await params;
  if (!plates.includes(plate)) return new Response(null, { status: 404 });
  const portrait = plate.endsWith("-portrait.svg");
  const width = portrait ? doorFold.width : 1672;
  const height = portrait ? 1024 : 941;
  const original = await readFile(join(process.cwd(), "public/illustrations/studio-wall", plate.replace(/\.svg$/, ".webp")));
  const drawing = plate.includes("-canopy-") ? doorway()
    : `<use href="#painting"/>${graphiteLines(portrait, plate.startsWith("dark-"))}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs><image id="painting" width="${width}" height="${height}" href="data:image/webp;base64,${original.toString("base64")}"/></defs>
    ${drawing}
  </svg>`;
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml; charset=utf-8" } });
}
