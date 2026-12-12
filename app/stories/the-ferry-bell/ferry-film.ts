import { linkPrintProgram } from "@/components/illustrated-story/printProgram";
import { between } from "@/components/illustrated-story/progress";
import type { FilmShot, StoryFilm } from "@/components/illustrated-story/useReaderFilm";
import { printId, scenes } from "./scenes";
import { cuts, printFocus, type Mark, type Match } from "./shots";
import { vertex, fragment } from "./ferry-shaders";
import reach from "./layers/reach.webp";
import reachPortrait from "./layers/reach-portrait.webp";

type Shot = FilmShot & { print: HTMLImageElement; beforeBridge?: HTMLImageElement };
type Frame = [number, number, number, number];

async function loadPrint(src: string) {
  const image = new Image();
  image.decoding = "async";
  image.src = src;
  await image.decode();
  return image;
}

function frame(shot: Shot, aspect: number): Frame {
  const ratio = aspect * shot.print.naturalHeight / shot.print.naturalWidth;
  const w = Math.min(1, ratio), h = Math.min(1, 1 / ratio);
  const [x, y] = printFocus(printId(scenes[shot.index]), shot.portrait);
  return [x * (1 - w), y * (1 - h), w, h];
}

// Move two independent cameras to a common sightline. Limit the travel
// by the remaining paint on BOTH sides of the cut, even on a square crop.
function register(a: Frame, b: Frame, [from, to, near, far]: Match, t: number) {
  for (const axis of [0, 1]) {
    const x = (from[axis] + from[axis + 2]) / 2000;
    const y = (to[axis] + to[axis + 2]) / 2000;
    const spanA = a[axis + 2] / near, spanB = b[axis + 2] / far;
    const low = Math.max(.18, 1 - (1 - x) / spanA, 1 - (1 - y) / spanB);
    const high = Math.min(.82, x / spanA, y / spanB);
    const aim = Math.min(high, Math.max(low, axis === 0 ? .56 : .5));
    function move(rect: Frame, point: number, zoom: number, time: number) {
      // Interpolate focal length, so a long push doesn't rush at the end.
      const size = rect[axis + 2];
      const start = (point - rect[axis]) / size;
      const span = size / Math.pow(zoom, time);
      rect[axis] = Math.max(0, Math.min(1 - span, point - (start + (aim - start) * time) * span));
      rect[axis + 2] = span;
    }
    move(a, x, near, between(t, 0, .56));
    move(b, y, far, between(1 - t, 0, .56));
  }
}

// Project the two ends of the physical object into isotropic screen units.
function project(mark: Mark, [x, y, w, h]: Frame, aspect: number): Frame {
  return [
    (mark[0] / 1000 - x) * aspect / w, (mark[1] / 1000 - y) / h,
    (mark[2] / 1000 - x) * aspect / w, (mark[3] / 1000 - y) / h,
  ];
}

export const ferryFilm: StoryFilm<Shot> = {
  nativeHolds: true,
  turnMs: 1850,
  connections: scenes.slice(1).map((scene, i) => `${scenes[i].id}-to-${scene.id}`),
  async loadShot(index, portrait) {
    const scene = scenes[index];
    const edition = portrait ? "portrait" : "image";
    const [print, beforeBridge] = await Promise.all([
      loadPrint(scene[edition].src),
      scene.id === "timber" ? loadPrint((portrait ? reachPortrait : reach).src).catch(() => undefined) : undefined,
    ]);
    return { index, portrait, print, beforeBridge };
  },
  createProjection(canvas) {
    const gl = canvas.getContext("webgl", {
      alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power",
    });
    if (!gl) return null;
    const program = linkPrintProgram(gl, vertex, fragment);
    if (!program) return null;
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const location = (name: string) => gl.getUniformLocation(program, name);
    const frameA = location("frameA"), frameB = location("frameB");
    const a = location("markA"), b = location("markB");
    const ratio = location("aspect"), time = location("turn"), shot = location("shot");
    gl.uniform1i(location("firstPrint"), 0);
    gl.uniform1i(location("nextPrint"), 1);
    gl.uniform1i(location("river"), 2);
    const textures = new Map<HTMLImageElement, WebGLTexture>();

    const bind = (unit: number, print: HTMLImageElement) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      const cached = textures.get(print);
      if (cached) {
        gl.bindTexture(gl.TEXTURE_2D, cached);
        return;
      }
      const texture = gl.createTexture();
      if (!texture) return;
      textures.set(print, texture);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, print);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };

    return {
      maxSize: [2048, 2048],
      paint(view, from, to, join) {
        const first = join === 1 ? to : from;
        const id = scenes[first.index].id;
        const aspect = view.w / view.h;
        const start = frame(first, aspect);
        const moving = join > 0 && join < 1 && from !== to && id !== "cart";
        if (moving) {
          const end = frame(to, aspect);
          const cut = cuts[id][from.portrait ? "tall" : "wide"];
          register(start, end, cut, join);
          gl.uniform4fv(a, project(cut[0], start, aspect));
          gl.uniform4fv(b, project(cut[1], end, aspect));
          gl.uniform4fv(frameB, end);
        }
        gl.uniform4fv(frameA, start);
        gl.uniform1f(ratio, aspect);
        gl.uniform1f(time, moving ? join : 0);
        gl.uniform1i(shot, first.index);
        bind(0, first.print);
        bind(1, moving ? to.print : first.print);
        bind(2, moving ? from.beforeBridge ?? to.print : first.print);
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      forget({ print, beforeBridge }) {
        for (const image of [print, beforeBridge]) {
          if (!image) continue;
          gl.deleteTexture(textures.get(image) ?? null);
          textures.delete(image);
        }
      },
      dispose() {
        for (const texture of textures.values()) gl.deleteTexture(texture);
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
      },
    };
  },
};
