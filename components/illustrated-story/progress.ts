export const clamp = (n: number) => Math.min(1, Math.max(0, n));
export function between(t: number, start: number, end: number) {
  const x = clamp((t - start) / (end - start));
  return x * x * (3 - 2 * x);
}
