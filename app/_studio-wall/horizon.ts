// Lower edge of the visible sky in each print. Each column gives x, the
// tent roof, and the near edge of the ribbon, in hundredths of the plate.
// The doorway between them has a level sill.
function skyWindow(sill: number, columns: readonly [number, number, number][]) {
  const edge = columns.map(([x, roof, ribbon]) =>
    `${x}% calc(${roof}% + (${sill}% - ${roof}%) * var(--through-door) + (${ribbon}% - ${sill}%) * var(--through-light))`
  );
  return `polygon(0 0, ${edge.join(", ")}, 100% 0)`;
}

export const skyWindows = {
  wide: skyWindow(69.3, [
    [0, 63, 66], [56.8, 63, 65.8], [60, 60.7, 65], [64, 54.9, 64],
    [68, 48.9, 62.6], [71, 45.7, 61.4], [73.8, 42.8, 60],
    [76, 46.3, 58.7], [78, 49.5, 56.6], [86.7, 63.3, 54], [100, 63.3, 54],
  ]),
  tall: skyWindow(82.5, [
    [0, 76, 84], [39, 76, 84], [49, 72.3, 83.3], [56, 68.9, 82.7],
    [63, 66.1, 82.3], [69, 64.2, 80.9], [71.5, 63.5, 80.3],
    [75, 65.3, 78.9], [85, 70, 77], [97.2, 76, 77], [100, 76, 77],
  ]),
};
