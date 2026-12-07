// Bake the held shots for native playback using the same artwork as the live
// morphs. Run with node --import tsx, Playwright installed and ffmpeg on PATH.
import { readFile, mkdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { once } from "node:events";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = join(process.cwd(), "app/stories/the-weight-of-a-line");
const { vertex, fragment, stamps } = require(join(root, "river-ink.ts"));
const { drawingsPerSecond } = require(join(root, "river-motion.ts"));
const { detailBoxes } = require(join(root, "detail-layout.ts"));
const ids = [
  "cover",
  "notebook",
  "measure",
  "low-water",
  "second-reader",
  "november",
  "memory",
  "next-crossing",
];
const output = join(process.cwd(), "public/illustrations/the-weight-of-a-line");
const width = 1152,
  height = 768;
async function asset(name) {
  return "data:image/webp;base64," + (await readFile(join(root, "art", name + ".webp"))).toString("base64");
}

async function expose(page, id) {
  const box = detailBoxes[id];
  const [print, register, detail] = await Promise.all([
    asset(id),
    asset("ink-register"),
    box && asset(id + "-cut"),
  ]);
  await page.evaluate(
    async ({ width, height, vertex, fragment, index, stamp, box, print, register, detail }) => {
      const canvas = document.querySelector("canvas");
      canvas.width = width;
      canvas.height = height;
      const gl = canvas.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: true });
      if (!gl) throw Error("A WebGL renderer is required to expose the print");
      const program = gl.createProgram();
      for (const [type, source] of [
        [gl.VERTEX_SHADER, vertex],
        [gl.FRAGMENT_SHADER, fragment],
      ]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const attr = gl.getAttribLocation(program, "position");
      gl.enableVertexAttribArray(attr);
      gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
      const loc = (name) => gl.getUniformLocation(program, name);
      for (const [unit, name, url] of [
        [0, "firstPrint", print],
        [1, "inkRegister", register],
        [2, "detailMap", detail || register],
      ]) {
        const image = new Image();
        image.src = url;
        await image.decode();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        for (const p of [gl.TEXTURE_MAG_FILTER, gl.TEXTURE_MIN_FILTER])
          gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
        for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
          gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
        gl.uniform1i(loc(name), unit);
      }
      gl.viewport(0, 0, width, height);
      gl.uniform4f(loc("crop"), 0, 0, 1, 1);
      gl.uniform1f(loc("scene"), index);
      gl.uniform1f(loc("gesture"), 1);
      gl.uniform4fv(loc("stampA"), stamp);
      if (box)
        gl.uniform4fv(
          loc("detailBox"),
          box.map((v, i) => v / (i % 2 ? 512 : 768)),
        );
      const time = loc("time");
      window.exposeFrame = (t) => {
        gl.uniform1f(time, t);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return canvas.toDataURL("image/png").split(",")[1];
      };
    },
    {
      width,
      height,
      vertex,
      fragment,
      index: ids.indexOf(id),
      stamp: stamps[ids.indexOf(id)],
      box,
      print,
      register,
      detail,
    },
  );
}

async function render(browser, id) {
  const page = await browser.newPage();
  const temp = join(output, id + ".partial.mp4");
  let encoder;
  try {
    await page.setContent("<canvas></canvas>");
    await expose(page, id);
    encoder = spawn(
      process.env.FFMPEG_BIN || "ffmpeg",
      [
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-framerate",
        String(drawingsPerSecond),
        "-c:v",
        "png",
        "-i",
        "pipe:0",
        "-an",
        "-vf",
        "scale=out_color_matrix=bt709:out_range=tv",
        "-colorspace",
        "bt709",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "bt709",
        "-pix_fmt",
        "yuv420p",
        "-c:v",
        "libx264",
        "-refs",
        "12",
        "-bf",
        "0",
        "-preset",
        "fast",
        "-crf",
        "18",
        "-movflags",
        "+faststart",
        temp,
      ],
      { stdio: ["pipe", "ignore", "inherit"] },
    );
    const done = once(encoder, "close");
    // Two-, three- and four-drawing cycles coincide after twelve exposures.
    // At six frames per second, each photographed cel holds for 167 ms.
    const cels = [];
    for (let frame = 0; frame < 12; frame++) {
      const png = await page.evaluate((t) => window.exposeFrame(t), frame / drawingsPerSecond);
      cels.push(Buffer.from(png, "base64"));
    }
    for (let exposure = 0; exposure < 10 * drawingsPerSecond; exposure++) {
      if (!encoder.stdin.write(cels[exposure % cels.length])) await once(encoder.stdin, "drain");
    }
    encoder.stdin.end();
    const [code] = await done;
    if (code !== 0) throw Error("ffmpeg exited with code " + code);
    await rename(temp, join(output, id + ".mp4"));
    console.log("Rendered " + id);
  } finally {
    if (encoder && encoder.exitCode === null) encoder.kill();
    await rm(temp, { force: true });
    await page.close();
  }
}

await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const selected = process.argv.slice(2);
  for (const id of selected.length ? selected : ids) {
    if (!ids.includes(id)) throw Error("Unknown print " + id);
    await render(browser, id);
  }
} finally {
  await browser.close();
}
