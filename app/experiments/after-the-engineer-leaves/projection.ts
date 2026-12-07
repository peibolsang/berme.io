import { between, type Shot } from "./gestures";
import { connections } from "./direction";
import { deskInset } from "./shared-desk";
import { figureMeshes } from "./figure-registration";
import { pencilStroke, pencilTravel } from "./pencil-motion";
import { passPaper, type Layer } from "./choreography";
import { fragment, vertex } from "./printing";

export { connections };

type View = { w: number; h: number };
type Rect = readonly [number, number, number, number];
const noInk: Rect = [0, 0, 0, 0];

// The sampling rectangle is constant throughout the shot, including its entrances and exits.
function framing(shot: Shot, view: View): Rect {
  const cover = Math.max(view.w / shot.width, view.h / shot.height);
  const w = view.w / (shot.width * cover),
    h = view.h / (shot.height * cover);
  const middling = !shot.portrait && view.w / view.h <= 4 / 3;
  const doorwayFocus = middling ? 0.82 : shot.portrait ? 0.5 : 0.65;
  const deskFocus = shot.portrait ? 0.35 : view.w / view.h <= 1.55 ? 0.36 : 0.15;
  const focal = [doorwayFocus, 0.5, middling ? 0.56 : 0.5, deskFocus, deskFocus, 0.5, shot.portrait ? 0.32 : 0.91, 0.72][shot.index];
  const verticalFocus =
    shot.portrait && view.w / view.h >= 0.8
      ? [0.83, 0.24, 0.12, 0.8, 0.8, 0.21, 0.72, 0.28][shot.index]
      : 0.5;
  const inset = !shot.portrait && (shot.index === 3 || shot.index === 4) ? deskInset : 0;
  return [(1 - w) * focal - inset, (1 - h) * verticalFocus, w, h];
}

function program(gl: WebGLRenderingContext, modern: boolean) {
  const shaders: WebGLShader[] = [];
  const pipeline = gl.createProgram();
  if (!pipeline) return null;
  try {
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw Error("Shader unavailable");
      shaders.push(shader);
      const code = modern
        ? "#version 300 es\n" +
          (type === gl.VERTEX_SHADER
            ? source.replace("attribute ", "in ").replace("varying ", "out ")
            : source
                .replace("varying ", "in ")
                .replace("precision highp float;", "precision highp float;\nout vec4 resultColor;")
                .replaceAll("texture2D(", "texture(")
                .replaceAll("gl_FragColor", "resultColor"))
        : source;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(shader) ?? "Shader compilation failed");
      gl.attachShader(pipeline, shader);
    }
    gl.linkProgram(pipeline);
    if (!gl.getProgramParameter(pipeline, gl.LINK_STATUS)) throw Error("Unable to link the print compositor");
    return pipeline;
  } catch (error) {
    console.warn("Illustrated essay compositor unavailable", error);
    gl.deleteProgram(pipeline);
    return null;
  } finally {
    for (const shader of shaders) gl.deleteShader(shader);
  }
}

export function createProjection(canvas: HTMLCanvasElement) {
  const options: WebGLContextAttributes = {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
    powerPreference: "low-power",
  };
  const advanced = canvas.getContext("webgl2", options);
  const gl = advanced ?? canvas.getContext("webgl", options);
  if (!gl) return null;
  const pipeline = program(gl, !!advanced);
  if (!pipeline) return null;
  gl.useProgram(pipeline);
  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(pipeline, "position");
  gl.enableVertexAttribArray(position);
  const partner = gl.getAttribLocation(pipeline, "partner");
  const poses = figureMeshes.map((mesh) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
    return { buffer, count: mesh.length / 4 };
  });
  let activeBuffer: WebGLBuffer | null = null;
  const uniforms = Object.fromEntries(
    [
      "cropA",
      "cropB",
      "boxA",
      "boxB",
      "proofSize",
      "gutters",
      "aspect",
      "sceneA",
      "sceneB",
      "join",
      "clock",
      "breezeStrength",
      "breezeBox",
      "actionA",
      "actionB",
      "strengthA",
      "strengthB",
      "poseProgress",
      "separated",
      "pageA[0]",
      "pageB[0]",
      "flight[0]",
      "paperHoldA",
      "paperHoldB",
      "stroke[0]",
      "penGesture",
      "penLength",
      "pixelProof",
      ...["A", "B"].flatMap((side) =>
        ["paper", "grip"].flatMap((part) => ["Box", "Ground", "Ink"].map((key) => part + key + side)),
      ),
    ].map((name) => [name, gl.getUniformLocation(pipeline, name)]),
  );
  ["printA", "inkA", "mapA", "printB", "inkB", "mapB", "tableA", "handsA"].forEach((name, unit) =>
    gl.uniform1i(gl.getUniformLocation(pipeline, name), unit),
  );
  const textures = new Map<HTMLImageElement, WebGLTexture>();
  let lastStroke: { progress: number; view: View; portrait: boolean } | undefined;
  const transparent = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, transparent);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));

  function bind(unit: number, image?: HTMLImageElement, premultiply = false) {
    gl!.activeTexture(gl!.TEXTURE0 + unit);
    if (!image) {
      gl!.bindTexture(gl!.TEXTURE_2D, transparent);
      return;
    }
    let texture = textures.get(image);
    if (!texture) {
      texture = gl!.createTexture()!;
      gl!.bindTexture(gl!.TEXTURE_2D, texture);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
      gl!.pixelStorei(gl!.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, image);
      if (advanced) {
        gl!.generateMipmap(gl!.TEXTURE_2D);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
      }
      textures.set(image, texture);
    } else gl!.bindTexture(gl!.TEXTURE_2D, texture);
  }

  function layer(part: "paper" | "grip", side: "A" | "B", layer?: Layer) {
    gl!.uniform4fv(uniforms[part + "Box" + side], layer?.box ?? noInk);
    gl!.uniform4fv(uniforms[part + "Ground" + side], layer?.ground ?? noInk);
    gl!.uniform4fv(uniforms[part + "Ink" + side], layer?.ink ?? noInk);
    if (part === "paper") gl!.uniform4fv(uniforms["paperHold" + side], layer?.hold ?? noInk);
  }

  return {
    maxSize: gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array,
    paint(view: View, a: Shot, b: Shot, t: number, clock: number, action: number, breezeStrength: number) {
      const ra = framing(a, view),
        rb = framing(b, view);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      // During the pose change the ambient plant and coat are at rest. Reuse those
      // two texture units for the empty rooms, including on eight-sampler WebGL 1.
      const separated = a.index === 6 && t >= 0.04 && t <= 0.89;
      gl.uniform1f(uniforms.separated, Number(separated));
      bind(0, a.print);
      bind(1, separated ? a.studio : a.ink, !separated);
      // Registration maps are free on the two resting frames. Reuse their units
      // for a native-resolution detail without raising the WebGL 1 sampler count.
      const breeze = t === 0 ? a.breeze : t === 1 ? b.breeze : undefined;
      gl.uniform4fv(uniforms.breezeBox, breeze?.cut.box ?? noInk);
      gl.uniform1f(uniforms.breezeStrength, breezeStrength);
      const holdA = t === 0 ? (a.writer ?? a.pencil ?? a.doorEdge ?? breeze?.plate) : undefined;
      const holdB = t === 1 ? (b.writer ?? b.pencil ?? b.doorEdge ?? breeze?.plate) : undefined;
      const arrival = a.index === 3 && t > 0 && t < 1;
      bind(2, arrival ? a.arrival : holdA ?? (a.index === 1 ? a.hands : a.exposure));
      bind(3, b.print);
      bind(4, separated ? b.studio : b.ink, !separated);
      bind(5, arrival ? b.arrival : holdB ?? (b.index === 1 ? b.hands : b.exposure));
      bind(6, a.index === 1 ? a.tabletop : a.objects, a.index !== 1);
      bind(7, b.index === 1 ? b.tabletop : b.objects, b.index !== 1);
      layer("paper", "A", a.props?.sheet);
      layer("grip", "A", a.props?.grip);
      layer("paper", "B", b.props?.sheet);
      layer("grip", "B", b.props?.grip);
      if (t > 0 && t < 1) {
        if (a.index === 6) {
          if (
            !lastStroke ||
            t !== lastStroke.progress ||
            view.w !== lastStroke.view.w ||
            view.h !== lastStroke.view.h ||
            a.portrait !== lastStroke.portrait
          ) {
            const line = pencilStroke(a, ra, rb, t);
            gl.uniform3fv(uniforms["stroke[0]"], line.mark);
            gl.uniform2fv(uniforms["pageA[0]"], line.source);
            gl.uniform2fv(uniforms["pageB[0]"], line.destination);
            gl.uniform2fv(uniforms["flight[0]"], line.surface);
            gl.uniform2fv(uniforms.penGesture, line.hand);
            gl.uniform1f(uniforms.penLength, line.laid);
            lastStroke = { progress: t, view, portrait: a.portrait };
          }
          gl.uniform1f(uniforms.pixelProof, (a.width * ra[2]) / gl.drawingBufferWidth);
        } else if (a.index === 1 || a.index === 2 || a.index === 3 || a.index === 5) {
          lastStroke = undefined;
          const paper = passPaper(a, b, ra, rb, t);
          if (paper) {
            gl.uniform2fv(uniforms["pageA[0]"], paper.from);
            gl.uniform2fv(uniforms["pageB[0]"], paper.to);
            gl.uniform2fv(uniforms["flight[0]"], paper.current);
          }
        }
      }
      gl.uniform4f(uniforms.cropA, ...ra);
      gl.uniform4f(uniforms.cropB, ...rb);
      gl.uniform4f(uniforms.boxA, ...((a.detail?.box as Rect | undefined) ?? noInk));
      gl.uniform4f(uniforms.boxB, ...((b.detail?.box as Rect | undefined) ?? noInk));
      gl.uniform2f(uniforms.proofSize, a.width, a.height);
      gl.uniform2f(uniforms.gutters, a.ink ? 4 / a.ink.height : 0, b.ink ? 4 / b.ink.height : 0);
      const short = Math.min(view.w, view.h);
      gl.uniform2f(uniforms.aspect, view.w / short, view.h / short);
      gl.uniform1f(uniforms.sceneA, a.index);
      gl.uniform1f(uniforms.sceneB, b.index);
      gl.uniform1f(uniforms.join, t);
      gl.uniform1f(uniforms.clock, clock);
      gl.uniform1f(uniforms.actionA, action);
      // The departing coat belongs to the final scene, after both pencils have handed off.
      gl.uniform1f(uniforms.actionB, b.index === 7 ? action * between(t, 0.945, 1) : 0);
      gl.uniform1f(uniforms.strengthA, 1 - between(t, 0, a.index === 6 ? 0.035 : 0.24));
      gl.uniform1f(uniforms.strengthB, between(t, a.index === 6 ? 0.89 : 0.76, 1));
      const moving = a.index === 6 && t > 0 && t < 1;
      const pose = moving ? poses[Number(a.portrait)] : undefined;
      const buffer = pose?.buffer ?? corners;
      if (buffer !== activeBuffer) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.vertexAttribPointer(position, 2, gl.FLOAT, false, pose ? 16 : 0, 0);
        if (pose) {
          gl.enableVertexAttribArray(partner);
          gl.vertexAttribPointer(partner, 2, gl.FLOAT, false, 16, 8);
        } else gl.disableVertexAttribArray(partner);
        activeBuffer = buffer;
      }
      gl.uniform1f(uniforms.poseProgress, pose ? pencilTravel(t) : -1);
      gl.drawArrays(gl.TRIANGLES, 0, pose?.count ?? 3);
    },
    forget(shot: Shot) {
      for (const image of [
        shot.print,
        shot.ink,
        shot.exposure,
        shot.breeze?.plate,
        shot.tabletop,
        shot.studio,
        shot.doorEdge,
        shot.writer,
        shot.pencil,
        shot.arrival,
        shot.hands,
        shot.objects,
      ]) {
        if (!image) continue;
        const texture = textures.get(image);
        if (texture) gl.deleteTexture(texture);
        textures.delete(image);
      }
    },
    dispose() {
      for (const texture of textures.values()) gl.deleteTexture(texture);
      textures.clear();
      gl.deleteTexture(transparent);
      for (const pose of poses) gl.deleteBuffer(pose.buffer);
      gl.deleteBuffer(corners);
      gl.deleteProgram(pipeline);
    },
  };
}
