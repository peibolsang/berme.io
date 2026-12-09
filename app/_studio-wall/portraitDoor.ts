// Open the portrait tent a little wider around the final sun. Both outside
// edges stay on the paper. The camera and the soles use the same fold.
export const doorFold = { width: 512, seam: 288, foldedSeam: 242 } as const;

export function insideTentX(x: number) {
  const { width, seam, foldedSeam } = doorFold;
  const px = x * width / 1000;
  const folded = px < seam
    ? px * foldedSeam / seam
    : foldedSeam + (px - seam) * (width - foldedSeam) / (width - seam);
  return folded * 1000 / width;
}
