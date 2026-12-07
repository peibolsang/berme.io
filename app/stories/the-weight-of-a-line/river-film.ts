import { between } from "@/components/illustrated-story/progress";
import { scenes } from "./scenes";
import { cuts, fragment, stamps, vertex } from "./river-ink";
import register from "./art/ink-register.webp";

import { detailBoxes, type DetailId } from "./detail-layout";
import leaf from "./art/notebook-cut.webp";
import compass from "./art/measure-cut.webp";
import tracing from "./art/second-reader-cut.webp";
import fieldMap from "./art/november-cut.webp";
import photo from "./art/memory-cut.webp";
import lastMap from "./art/next-crossing-cut.webp";

const cutsByScene = {
  notebook: leaf,
  measure: compass,
  "second-reader": tracing,
  november: fieldMap,
  memory: photo,
  "next-crossing": lastMap,
} satisfies Record<DetailId, typeof leaf>;

function hasDetail(id: string): id is DetailId {
  return Object.hasOwn(cutsByScene, id);
}

function linkProgram(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  if (!program) return null;
  const shaders: WebGLShader[] = [];
  try {
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw Error("Shader unavailable");
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(shader) ?? "Shader failed");
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error("Unable to link river film");
    return program;
  } catch (error) {
    console.warn("River story is using still prints.", error);
    gl.deleteProgram(program);
    return null;
  } finally {
    shaders.forEach((shader) => gl.deleteShader(shader));
  }
}

type RiverShot = {
  index: number;
  portrait: boolean;
  print: HTMLImageElement;
  register: HTMLImageElement;
  detail?: HTMLImageElement;
};

async function decode(url: string) {
  const image = new Image();
  image.decoding = "async";
  image.src = url;
  await image.decode();
  return image;
}

let inkRegister: Promise<HTMLImageElement> | undefined;
async function loadShot(index: number, portrait: boolean): Promise<RiverShot> {
  inkRegister ??= decode(register.src).catch((error: unknown) => {
    inkRegister = undefined;
    throw error;
  });
  const { id, image } = scenes[index];
  const [print, atlas, detail] = await Promise.all([
    decode(image.src),
    inkRegister,
    hasDetail(id) ? decode(cutsByScene[id].src) : undefined,
  ]);
  return { index, portrait, print, register: atlas, detail };
}

function createProjection(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
  });
  if (!context) return null;
  const gl = context;
  const program = linkProgram(gl);
  if (!program) return null;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const time = uniform("time"),
    turn = uniform("turn"),
    scene = uniform("scene");
  const marks = ["startMark", "endMark", "startDetail", "endDetail"].map(uniform);
  const stampA = uniform("stampA"),
    stampB = uniform("stampB");
  const crop = uniform("crop");
  const detailBox = uniform("detailBox"),
    gesture = uniform("gesture");
  gl.uniform1i(uniform("firstPrint"), 0);
  gl.uniform1i(uniform("nextPrint"), 1);
  gl.uniform1i(uniform("inkRegister"), 2);
  gl.uniform1i(uniform("detailMap"), 3);

  const textures = new Map<HTMLImageElement, WebGLTexture>();
  function bind(unit: number, image: HTMLImageElement) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    let texture = textures.get(image);
    if (!texture) {
      texture = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      textures.set(image, texture);
    } else {
      gl.bindTexture(gl.TEXTURE_2D, texture);
    }
  }

  return {
    maxSize: gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array,
    paint(
      view: { w: number; h: number },
      from: RiverShot,
      to: RiverShot,
      join: number,
      clock: number,
      _ending: number,
      gestureStrength: number,
    ) {
      const t = between(join, 0, 1);
      const a = t === 1 ? to : from;
      const b = t === 0 ? a : to;
      const crossing = a.index !== b.index;
      bind(0, a.print);
      bind(1, b.print);
      bind(2, a.register);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);

      // Match the poster's object-fit: cover and object-position at both ends.
      // Carry the camera along with the registered pigment between those crops.
      const scale = Math.max(view.w / a.print.naturalWidth, view.h / a.print.naturalHeight);
      const w = view.w / (a.print.naturalWidth * scale);
      const h = view.h / (a.print.naturalHeight * scale);
      const fromFocus = scenes[from.index].focus;
      const toFocus = scenes[to.index].focus;
      const x = (fromFocus[0] + (toFocus[0] - fromFocus[0]) * t) / 100;
      const y = (fromFocus[1] + (toFocus[1] - fromFocus[1]) * t) / 100;
      gl.uniform4f(crop, (1 - w) * x, (1 - h) * y, w, h);
      gl.uniform1f(scene, a.index);
      gl.uniform1f(time, clock);
      gl.uniform1f(turn, crossing ? t : 0);
      gl.uniform4f(stampA, ...stamps[a.index]);
      if (!crossing) {
        const id = scenes[a.index].id;
        bind(3, a.detail ?? a.register);
        if (hasDetail(id)) {
          const [left, top, width, height] = detailBoxes[id];
          gl.uniform4f(detailBox, left / 768, top / 512, width / 768, height / 512);
        }
        gl.uniform1f(gesture, gestureStrength * between(clock, 0, 0.3));
      } else {
        gl.uniform1f(gesture, 0);
        // Keep every sampler complete on a direct jump into a transition.
        bind(3, a.register);
        const [stroke, detail] = cuts[a.index];
        gl.uniform4f(stampB, ...stamps[b.index]);
        [stroke[0], stroke[1], detail[0], detail[1]].forEach((line, i) => gl.uniform4f(marks[i], ...line));
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    forget(shot: RiverShot) {
      for (const image of [shot.print, shot.detail]) {
        if (!image) continue;
        const texture = textures.get(image);
        if (texture) gl.deleteTexture(texture);
        textures.delete(image);
      }
    },
    dispose() {
      textures.forEach((texture) => gl.deleteTexture(texture));
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

export const riverFilm = {
  connections: [
    "line-to-notebook",
    "line-to-compass",
    "span-to-stones",
    "stones-to-tracing",
    "tracing-to-flood",
    "flood-to-photograph",
    "pin-to-sunset",
  ],
  createProjection,
  loadShot,
};
