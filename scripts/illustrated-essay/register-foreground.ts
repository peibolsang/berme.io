import sharp from "sharp";

// In the proofs the clerk's hair and the sky have a hard ink edge. Snap the tracing to that edge
// before using it as a foreground holdout. Distances travel cheaply through similar colours.
export async function registerForeground(
  ink: Buffer,
  coarse: Buffer,
  w: number,
  h: number,
  radius = 8,
) {
  const aperture = await sharp(coarse, {
    raw: { width: w, height: h, channels: 1 },
  })
    .blur(radius)
    .greyscale()
    .raw()
    .toBuffer();
  const colors = await sharp(ink, { raw: { width: w, height: h, channels: 3 } })
    .blur(1.7)
    .raw()
    .toBuffer();
  const inside = new Float32Array(w * h),
    outside = new Float32Array(w * h);
  for (let i = 0; i < inside.length; i++) {
    inside[i] = aperture[i] > 250 ? 0 : 1e6;
    outside[i] = aperture[i] < 5 ? 0 : 1e6;
  }
  for (let pass = 0; pass < 6; pass++) {
    const step = pass % 2 ? -1 : 1;
    for (let n = 0; n < w * h; n++) {
      const i = step === 1 ? n : w * h - 1 - n;
      if (aperture[i] < 5 || aperture[i] > 250) continue;
      const x = i % w,
        y = Math.floor(i / w);
      for (const j of [
        (x === 0 && step === 1) || (x === w - 1 && step === -1) ? -1 : i - step,
        (y === 0 && step === 1) || (y === h - 1 && step === -1)
          ? -1
          : i - step * w,
      ]) {
        if (j < 0) continue;
        const dr = colors[i * 3] - colors[j * 3],
          dg = colors[i * 3 + 1] - colors[j * 3 + 1],
          db = colors[i * 3 + 2] - colors[j * 3 + 2];
        const cost = 1 + 0.22 * (dr * dr + dg * dg + db * db);
        inside[i] = Math.min(inside[i], inside[j] + cost);
        outside[i] = Math.min(outside[i], outside[j] + cost);
      }
    }
  }
  const exact = Buffer.from(inside.map((v, i) => (v < outside[i] ? 255 : 0)));
  return sharp(exact, { raw: { width: w, height: h, channels: 1 } })
    .blur(0.6)
    .greyscale()
    .raw()
    .toBuffer();
}
