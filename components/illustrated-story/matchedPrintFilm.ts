import type { FilmShot, StoryFilm } from "@/components/illustrated-story/useReaderFilm";
import { linkPrintProgram } from "@/components/illustrated-story/printProgram";
import { registration, type PrintMatch } from "./printRegistration";
import { fragment, vertex } from "./printMorphShaders";

type PrintShot = FilmShot & { print: HTMLImageElement };

const fullPrint = new Float32Array(
  [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]].flatMap(([x,y]) => [x,y,x,y,0,0,0]),
);

type PrintPlate = { image: { src: string }; portrait: { src: string } };
type Projection = ReturnType<StoryFilm<PrintShot>["createProjection"]>;

export function createMatchedPrintFilm(plates: readonly PrintPlate[], matches: readonly PrintMatch[], { bleed = 0 } = {}): StoryFilm<PrintShot> {
  return {
    nativeHolds: true,
    turnMs: 1800,
    connections: matches.map(match => match.name),
    async loadShot(index, portrait) {
      const print = new Image();
      print.decoding = "async";
      print.src = (portrait ? plates[index].portrait : plates[index].image).src;
      await print.decode();
      return { index, portrait, print };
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
  const centre = gl.getUniformLocation(program, "centre"), aspect = gl.getUniformLocation(program, "aspect");
  const marksA = gl.getUniformLocation(program, "marksA"), marksB = gl.getUniformLocation(program, "marksB");
  const turn = gl.getUniformLocation(program, "turn"), material = gl.getUniformLocation(program, "material");
  gl.uniform1i(gl.getUniformLocation(program, "firstPrint"), 0);
  gl.uniform1i(gl.getUniformLocation(program, "nextPrint"), 1);
  const meshes = new Map<number, { buffer: WebGLBuffer; count: number }>();
  const textures = new Map<HTMLImageElement, WebGLTexture>();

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
      bindPrint(0, first.print);
      bindPrint(1, crossing ? to.print : first.print);
      const match = crossing ? matches[from.index] : undefined;
      const edition = match?.[from.portrait ? "tall" : "wide"];
      const materialMesh = edition && "from" in edition ? edition : undefined;
      const id = materialMesh ? from.index + (from.portrait ? matches.length : 0) : -1;
      let mesh = meshes.get(id);
      if (!mesh) {
        const vertices = materialMesh ? registration(materialMesh, bleed) : fullPrint;
        mesh = { buffer: gl.createBuffer()!, count: vertices.length / 7 };
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
        meshes.set(id, mesh);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
      gl.vertexAttribPointer(attributes[0], 2, gl.FLOAT, false, 28, 0);
      gl.vertexAttribPointer(attributes[1], 2, gl.FLOAT, false, 28, 8);
      gl.vertexAttribPointer(attributes[2], 3, gl.FLOAT, false, 28, 16);
      const { naturalWidth, naturalHeight } = first.print;
      const fit = Math.max(view.w / naturalWidth, view.h / naturalHeight);
      const cropX = view.w / (naturalWidth * fit), cropY = view.h / (naturalHeight * fit);
      gl.uniform2f(crop, cropX, cropY);
      // Same object-position as the poster and video. Protect the lower marks on square screens.
      gl.uniform2f(centre, cropX * .5 + (1 - cropX) * (first.portrait ? .5 : .44),
        cropY * .5 + (1 - cropY) * (first.portrait ? .77 : .5));
      if (edition && "marks" in edition) {
        const { from: [a, b], to: [c, d] } = edition.marks;
        gl.uniform4f(marksA, a[0]/1000, a[1]/1000, b[0]/1000, b[1]/1000);
        gl.uniform4f(marksB, c[0]/1000, c[1]/1000, d[0]/1000, d[1]/1000);
        gl.uniform1f(aspect, naturalWidth / naturalHeight);
      }
      const [cx, cy, zoom] = edition?.camera ?? [.5, .5, 0];
      gl.uniform3f(camera, cx, cy, zoom);
      gl.uniform1f(turn, crossing ? join : 0);
      gl.uniform1f(material, match?.material ?? 0);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    },
    forget(shot) {
      const texture = textures.get(shot.print);
      if (texture) gl.deleteTexture(texture);
      textures.delete(shot.print);
    },
    dispose() {
      for (const texture of textures.values()) gl.deleteTexture(texture);
      for (const { buffer } of meshes.values()) gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
