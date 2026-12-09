import type { FilmShot, StoryFilm } from "@/components/illustrated-story/useReaderFilm";
import { linkPrintProgram } from "@/components/illustrated-story/printProgram";
import { between } from "./progress";
import { registration, type MeshEdition, type PrintMatch } from "./printRegistration";
import { fragment, vertex } from "./printMorphShaders";

type PrintShot = FilmShot & { print: HTMLImageElement; ground?: HTMLImageElement; positionX: number };

const fullPrint = new Float32Array(
  [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]].flatMap(([x,y]) => [x,y,x,y,0,0,0]),
);

type PrintAsset = { src: string; ground?: string; positionX?: number };
type PrintPlate = { image: PrintAsset; portrait: PrintAsset };
type Projection = ReturnType<StoryFilm<PrintShot>["createProjection"]>;

async function decode(src: string) {
  const print = new Image();
  print.decoding = "async";
  print.src = src;
  await print.decode();
  return print;
}

export function createMatchedPrintFilm(plates: readonly PrintPlate[], matches: readonly PrintMatch[], { bleed = 0 } = {}): StoryFilm<PrintShot> {
  return {
    nativeHolds: true,
    turnMs: 1800,
    connections: matches.map(match => match.name),
    async loadShot(index, portrait) {
      const asset = portrait ? plates[index].portrait : plates[index].image;
      const [print, ground] = await Promise.all([decode(asset.src), asset.ground ? decode(asset.ground) : undefined]);
      return { index, portrait, print, ground, positionX: asset.positionX ?? (portrait ? .5 : .44) };
    },
    createProjection: canvas => createProjection(canvas, matches, bleed),
  };
}

function createProjection(canvas: HTMLCanvasElement, matches: readonly PrintMatch[], bleed: number): Projection {
  const gl = canvas.getContext("webgl", {
    alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power",
  });
  if (!gl) return null;
  const program = linkPrintProgram(gl, vertex, fragment);
  if (!program) return null;
  gl.useProgram(program);
  const attributes = ["start", "finish", "surface"].map(name => gl.getAttribLocation(program, name));
  attributes.forEach(attribute => gl.enableVertexAttribArray(attribute));
  const crop = gl.getUniformLocation(program, "crop"), camera = gl.getUniformLocation(program, "camera");
  const foci = gl.getUniformLocation(program, "foci"), magnification = gl.getUniformLocation(program, "magnification");
  const horizon = gl.getUniformLocation(program, "horizon");
  const centre = gl.getUniformLocation(program, "centre"), aspect = gl.getUniformLocation(program, "aspect");
  const marksA = gl.getUniformLocation(program, "marksA"), marksB = gl.getUniformLocation(program, "marksB");
  const turn = gl.getUniformLocation(program, "turn"), material = gl.getUniformLocation(program, "material");
  gl.uniform1i(gl.getUniformLocation(program, "firstPrint"), 0);
  gl.uniform1i(gl.getUniformLocation(program, "nextPrint"), 1);
  const meshes = new Map<number, { buffer: WebGLBuffer; count: number }>();
  const textures = new Map<HTMLImageElement, WebGLTexture>();

  const bindMesh = (id: number, edition?: MeshEdition, layered = false) => {
    let mesh = meshes.get(id);
    if (!mesh) {
      const vertices = edition ? registration(edition, bleed, layered) : fullPrint;
      mesh = { buffer: gl.createBuffer()!, count: vertices.length / 7 };
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      meshes.set(id, mesh);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
    gl.vertexAttribPointer(attributes[0], 2, gl.FLOAT, false, 28, 0);
    gl.vertexAttribPointer(attributes[1], 2, gl.FLOAT, false, 28, 8);
    gl.vertexAttribPointer(attributes[2], 3, gl.FLOAT, false, 28, 16);
    return mesh.count;
  };

  const bindPrint = (unit: number, print: HTMLImageElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    let texture = textures.get(print);
    if (texture) { gl.bindTexture(gl.TEXTURE_2D, texture); return; }
    texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, print);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    textures.set(print, texture);
  };

  return {
    maxSize: [2048, 2048],
    paint(view, from, to, join) {
      const crossing = join > 0 && join < 1 && from.index !== to.index;
      const first = join === 1 ? to : from;
      const match = crossing ? matches[from.index] : undefined;
      const edition = match?.[from.portrait ? "tall" : "wide"];
      const materialMesh = edition && "from" in edition ? edition : undefined;
      const id = materialMesh ? from.index + (from.portrait ? matches.length : 0) : -1;
      const { naturalWidth, naturalHeight } = first.print;
      const fit = Math.max(view.w / naturalWidth, view.h / naturalHeight);
      const cropX = view.w / (naturalWidth * fit), cropY = view.h / (naturalHeight * fit);
      gl.uniform2f(crop, cropX, cropY);
      gl.uniform1f(aspect, naturalWidth / naturalHeight);
      // Same object-position as the poster and video. Protect the lower marks on square screens.
      const positionX = crossing ? from.positionX + (to.positionX - from.positionX) * between(join, 0, 1) : first.positionX;
      gl.uniform2f(centre, cropX * .5 + (1 - cropX) * positionX,
        cropY * .5 + (1 - cropY) * (first.portrait ? .77 : .5));
      if (edition && ("marks" in edition || "opening" in edition)) {
        const [a, b, c, d] = "opening" in edition ? edition.opening : [...edition.marks.from, ...edition.marks.to];
        gl.uniform4f(marksA, a[0]/1000, a[1]/1000, b[0]/1000, b[1]/1000);
        gl.uniform4f(marksB, c[0]/1000, c[1]/1000, d[0]/1000, d[1]/1000);
      }
      const framing = edition?.camera;
      const push = framing && !Array.isArray(framing) ? framing : undefined;
      gl.uniform1f(magnification, push?.magnification ?? 1);
      if (push) {
        gl.uniform4f(foci, push.from[0]/1000, push.from[1]/1000, push.to[0]/1000, push.to[1]/1000);
        const [fromY, toY] = push.horizon ?? [push.from[1], push.to[1]];
        gl.uniform2f(horizon, fromY/1000, toY/1000);
      }
      const [cx, cy, zoom] = Array.isArray(framing) ? framing : [.5, .5, 0];
      gl.uniform3f(camera, cx, cy, zoom);
      gl.uniform1f(turn, crossing ? join : 0);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      if (match?.layered && from.ground && to.ground) {
        bindPrint(0, from.ground);
        bindPrint(1, to.ground);
        gl.uniform1f(material, -1);
        gl.drawArrays(gl.TRIANGLES, 0, bindMesh(-1));
      }
      bindPrint(0, first.print);
      bindPrint(1, crossing ? to.print : first.print);
      gl.uniform1f(material, match?.material ?? 0);
      gl.drawArrays(gl.TRIANGLES, 0, bindMesh(id, materialMesh, match?.layered));
    },
    forget(shot) {
      for (const print of [shot.print, shot.ground]) {
        if (!print) continue;
        const texture = textures.get(print);
        if (texture) gl.deleteTexture(texture);
        textures.delete(print);
      }
    },
    dispose() {
      for (const texture of textures.values()) gl.deleteTexture(texture);
      for (const { buffer } of meshes.values()) gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
