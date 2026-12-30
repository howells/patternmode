import { joinClassNames } from "@patternmode/system";
import { useId } from "react";
import type { Ref } from "react";

import { cornerPosition, corners, getEdge, sameArea, setRegionEdge } from "./region-math";
import type {
  ImagePoint,
  ImageRegionAction,
  ImageRegionValue,
  ImageRegionEdge,
} from "./region-math";
import { useRegionKeys } from "./use-region-keys";
import { useRegionPointer } from "./use-region-pointer";

export type ImageRegionProps = {
  buttonRef?: Ref<HTMLButtonElement>;
  className?: string;
  /** Allow page scrolling over the photo when false. Handles remain draggable. */
  drawOnTouch?: boolean;
  /** Accessible name of the photo control. */
  label: string;
  /** A temporary area, or the starting value again when the edit is cancelled. */
  onChange?: (area: ImageRegionValue | null, action: ImageRegionAction) => void;
  /** One finished area, or null when cleared. */
  onCommit: (area: ImageRegionValue | null, action: ImageRegionAction) => void;
  /** A tap or keyboard selection of a point. The app decides what to do with it. */
  onPoint?: (point: ImagePoint) => void;
  value: ImageRegionValue | null;
} & ({ fit?: "fill"; aspect?: never } | { fit: "cover"; aspect: number });

const edges: ImageRegionEdge[] = ["Left", "Top", "Right", "Bottom"];
const percent = (fraction: number) => Math.round(fraction * 100);
const css = (fraction: number) => `${fraction * 100}%`;

const AreaFrame = ({ area, drawing }: { area: ImageRegionValue; drawing: boolean }) => (
  <>
    <span
      aria-hidden="true"
      className="patternmode-image-region__frame"
      style={{
        height: css(area.h),
        left: css(area.x),
        top: css(area.y),
        width: css(area.w),
      }}
    />
    {!drawing &&
      corners.map((corner) => {
        const { x, y } = cornerPosition(area, corner);

        return (
          <span
            aria-hidden="true"
            className="patternmode-image-region__pin"
            data-corner={corner}
            key={corner}
            style={{
              left: `clamp(6px, ${css(x)}, 100% - 6px)`,
              top: `clamp(6px, ${css(y)}, 100% - 6px)`,
            }}
          />
        );
      })}
  </>
);

const describe = (area: ImageRegionValue | null) =>
  area
    ? `Area at ${percent(area.x)}% from the left, ${percent(area.y)}% from the top. ${percent(area.w)}% wide, ${percent(area.h)}% high.`
    : "No area selected.";

const EdgeControls = ({
  value,
  keys,
  onCommit,
}: {
  value: ImageRegionValue;
  keys: ReturnType<typeof useRegionKeys>;
  onCommit: ImageRegionProps["onCommit"];
}) =>
  edges.map((edge) => {
    const limits = getEdge(keys.preview?.area ?? value, edge);

    return (
      <input
        {...keys.handlers(edge)}
        aria-label={`${edge} edge`}
        aria-valuetext={`${percent(limits.value)}%`}
        className="patternmode-image-region__sr"
        data-edge={edge}
        key={edge}
        max={limits.max * 100}
        min={limits.min * 100}
        onChange={(event) => {
          const next = setRegionEdge(value, edge, event.currentTarget.valueAsNumber / 100);

          if (!sameArea(value, next)) {
            onCommit(next, "resize");
          }
        }}
        step="any"
        type="range"
        value={limits.value * 100}
      />
    );
  });

const helpText = (value: ImageRegionValue | null, canSample: boolean) => {
  if (value === null) {
    return canSample
      ? "Enter chooses the middle. Arrow keys start an area."
      : "Enter creates an area.";
  }

  const edit = "Arrow keys move the area. Tab to adjust each edge. Delete clears it.";

  return canSample ? `${edit} Enter chooses the middle.` : edit;
};

/**
 * Put this layer over a photograph in a positioned frame. The host keeps
 * ownership of the image, pins and any sampling or work on the selected area.
 */
export const ImageRegion = (props: ImageRegionProps) => {
  const { buttonRef, className, drawOnTouch = true, label, onCommit, onPoint, value } = props;

  const instructions = useId();
  const status = useId();
  const pointer = useRegionPointer(props);
  const keys = useRegionKeys(props);
  const area = pointer.preview?.area ?? keys.preview?.area ?? value;
  const drawing = pointer.preview?.kind === "draw";

  const buttonStyle =
    props.fit === "cover"
      ? {
          height: `max(100%, ${100 / props.aspect}cqw)`,
          width: `max(100%, ${100 * props.aspect}cqh)`,
        }
      : undefined;

  return (
    <span
      className={joinClassNames("patternmode-image-region", className)}
      data-drawing={drawing || undefined}
      data-editing={pointer.preview?.kind ?? (keys.preview ? "key" : undefined)}
      data-scroll={!drawOnTouch || undefined}
      data-slot="image-region"
    >
      <button
        {...pointer.handlers}
        {...keys.handlers()}
        aria-describedby={`${instructions} ${status}`}
        aria-label={label}
        className="patternmode-image-region__surface"
        onClick={(event) => {
          // Pointer results are delivered at release. Only keyboard and
          // assistive-technology clicks should activate the button again.
          event.stopPropagation();

          if (event.detail === 0) {
            keys.activate();
          }
        }}
        ref={buttonRef}
        style={buttonStyle}
        type="button"
      >
        {area && <AreaFrame area={area} drawing={drawing} />}
      </button>
      <span className="patternmode-image-region__sr" id={instructions}>
        {helpText(value, onPoint !== undefined)}
      </span>
      <span aria-live="polite" className="patternmode-image-region__sr" id={status}>
        {describe(value)}
      </span>
      {value && <EdgeControls keys={keys} onCommit={onCommit} value={value} />}
    </span>
  );
};
