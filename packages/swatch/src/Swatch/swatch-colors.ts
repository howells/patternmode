import { deriveDistribution } from "@patternmode/system";

import type { SwatchColorStop } from "./swatch-types";

/** Whether a stop is a bare color string rather than a color with a ratio. */
export const isColorString = (stop: SwatchColorStop): stop is string => typeof stop === "string";

const toColorStop = (stop: SwatchColorStop): { color: string; ratio?: number } =>
  isColorString(stop) ? { color: stop } : stop;

/** Missing ratios weigh 1; invalid and negative ones are sanitized to 0 by the shared derivation. */
const getRatioWeight = (ratio: number | undefined): number => ratio ?? 1;

const formatPercent = (value: number): string =>
  `${Number.isInteger(value) ? value : Number(value.toFixed(2))}%`;

export const getSwatchColorsBackground = (
  colors: SwatchColorStop[] | undefined,
  blend: "smooth" | "step" = "step",
): string | undefined => {
  if (colors === undefined || colors.length === 0) {
    return undefined;
  }

  const [singleColor] = colors;

  if (colors.length === 1 && singleColor !== undefined) {
    return toColorStop(singleColor).color;
  }

  const stops = colors.map(toColorStop);

  /* Smooth blend: one position per stop, interpolated in OKLab so ramps
     read as a continuous region of color rather than discrete bands. Each
     stop sits at the cumulative midpoint of its ratio share (a 90/10 palette
     centers at 45% and 95%), so weighted palettes still read proportionally.
     Equal, missing, or all-zero ratios fall back to even spacing. */
  /* Bands and stops walk the shared percentages with a running cursor rather
     than reading `edges`: summing shares rounds differently from dividing a
     running weight, and the cursor keeps every stop position identical to the
     published output. */
  const weighted = deriveDistribution(stops.map((stop) => getRatioWeight(stop.ratio)));

  if (blend === "smooth") {
    const { percentages, sanitized } = weighted;

    const useEvenSpacing =
      weighted.total <= 0 || sanitized.every((weight) => weight === sanitized[0]);

    let cursor = 0;

    const parts = stops.map((stop, index) => {
      if (useEvenSpacing) {
        return `${stop.color} ${formatPercent((index / (stops.length - 1)) * 100)}`;
      }

      const share = percentages[index] ?? 0;
      const position = cursor + share / 2;
      cursor += share;

      return `${stop.color} ${formatPercent(position)}`;
    });

    return `linear-gradient(in oklab 90deg, ${parts.join(", ")})`;
  }

  /* Swatch policy for an all-zero palette: equal bands, not empty ones. */
  const { percentages } = weighted.total > 0 ? weighted : deriveDistribution(stops.map(() => 1));

  let cursor = 0;

  const parts = stops.map((stop, index) => {
    const start = cursor;

    const end = index === stops.length - 1 ? 100 : cursor + (percentages[index] ?? 0);

    cursor = end;

    return `${stop.color} ${formatPercent(start)} ${formatPercent(end)}`;
  });

  return `linear-gradient(90deg, ${parts.join(", ")})`;
};
