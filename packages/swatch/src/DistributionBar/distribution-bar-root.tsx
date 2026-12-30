import { deriveDistribution, joinClassNames } from "@patternmode/system";
import type { CSSProperties, HTMLAttributes } from "react";

import {
  deriveSegmentDistribution,
  wholeShares,
  withWeights,
} from "../Distribution/distribution-math";
import type { DistributionSegment } from "../Distribution/distribution-math";
import {
  DistributionSegmentLegend,
  DistributionSegments,
} from "../Distribution/distribution-parts";
import { useDistributionBar } from "./use-distribution-bar";
import type { DistributionSteps } from "./use-distribution-bar";

export interface DistributionBarProps
  extends Omit<HTMLAttributes<HTMLFieldSetElement>, "onChange">, DistributionSteps {
  /** Show the per-segment legend below the bar, or hide it. */
  legend?: "segments" | false;
  /** Preview distinct changes, including a rollback on cancellation. */
  onChange?: (segments: DistributionSegment[]) => void;
  /** Apply a change once on pointer release, key-up or blur. */
  onCommit?: (segments: DistributionSegment[]) => void;
  /** Weighted segments. Displayed percentages are derived from their total. */
  segments: DistributionSegment[];
}

// Keep a full touch target on the outer sides. Between close dividers, the
// halfway point belongs to the next pin. The track supplies the container width.
const reach = (width: number) => `max(0px, 1.375rem - ${width / 2}cqw)`;

const handleStyle = (edge: number, shares: number[], index: number): CSSProperties => {
  const style = {
    "--hit-left": index === 0 ? 0 : reach(shares[index] ?? 0),
    "--hit-right": index === shares.length - 2 ? 0 : reach(shares[index + 1] ?? 0),
    left: `calc(${edge}% - 1.375rem)`,
  };

  return style;
};

export const DistributionBar = ({
  className,
  dragStep,
  legend = "segments",
  minValue = 4,
  onChange,
  onCommit,
  segments,
  step = 1,
  ...props
}: DistributionBarProps) => {
  const { dragging, getHandleProps, keyAdjusting, trackRef, weights } = useDistributionBar({
    dragStep,
    minValue,
    onChange: (next) => onChange?.(withWeights(segments, next)),
    onCommit: (next) => onCommit?.(withWeights(segments, next)),
    step,
    weights: segments.map(({ value }) => value),
  });

  const shown = withWeights(segments, weights);
  const { edges, percentages } = deriveSegmentDistribution(shown);

  return (
    <fieldset
      {...props}
      className={joinClassNames("patternmode-distribution-bar", className)}
      data-dragging={dragging ? "true" : undefined}
      data-key-adjusting={keyAdjusting ? "true" : undefined}
      data-slot="distribution-bar"
    >
      <div className="patternmode-distribution-bar__track" ref={trackRef}>
        <DistributionSegments percentages={percentages} segments={shown} />
        {shown.slice(0, -1).map((segment, index) => {
          const next = shown[index + 1];

          if (!next) {
            return null;
          }

          const edge = edges[index + 1] ?? 0;
          const left = segment.label ?? segment.id;
          const right = next.label ?? next.id;
          // Slider values describe the share of the pair, even in a longer palette.
          const pair = deriveDistribution([segment.value, next.value]);
          const share = Math.round(pair.percentages[0] ?? 0);

          const min =
            pair.total > 0
              ? Math.round(Math.min(50, Math.max(0, (minValue / pair.total) * 100)))
              : 0;

          return (
            <button
              {...getHandleProps(index)}
              aria-label={`Adjust ${left} and ${right} distribution`}
              aria-orientation="horizontal"
              aria-valuemax={pair.total > 0 ? Math.max(100 - min, share) : 0}
              aria-valuemin={Math.min(min, share)}
              aria-valuenow={share}
              aria-valuetext={`${left} ${share}%, ${right} ${pair.total > 0 ? 100 - share : 0}%`}
              className="patternmode-distribution-bar__handle"
              key={`${segment.id}-${next.id}`}
              // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role, react-doctor/prefer-tag-over-role -- a native range cannot share a track with another divider
              role="slider"
              style={handleStyle(edge, percentages, index)}
              type="button"
            />
          );
        })}
      </div>
      {legend === "segments" ? (
        <DistributionSegmentLegend percentages={wholeShares(edges)} segments={shown} />
      ) : null}
    </fieldset>
  );
};
