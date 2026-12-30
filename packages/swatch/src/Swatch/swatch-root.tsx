import { useRender } from "@base-ui/react/use-render";
import { getObjectSizingStyle, isLightColor, joinClassNames } from "@patternmode/system";
import { isValidElement } from "react";
import type { CSSProperties, HTMLAttributes, MouseEvent, ReactNode } from "react";

import { getSwatchAtmosphereBackground } from "./swatch-atmosphere";
import { getSwatchColorsBackground } from "./swatch-colors";
import { getSwatchSizeVariableStyle } from "./swatch-types";
import type { SwatchProps } from "./swatch-types";

type SwatchRootStyle = CSSProperties & Record<"--patternmode-swatch-fill", string | undefined>;

interface SwatchContentProps {
  children: SwatchProps["children"];
  flat: boolean;
  Icon: SwatchProps["icon"];
  mediaStyle: CSSProperties;
  selected: boolean;
  transparencyBackdrop: boolean;
  unavailable: boolean;
}

interface RemovableSwatchProps {
  ariaLabel: string | undefined;
  children: ReactNode;
  className: string | undefined;
  dataProps: ReturnType<typeof getSwatchDataProps>;
  onRemove: () => void;
  removeLabel: string;
  rootStyle: SwatchRootStyle;
  props: HTMLAttributes<HTMLElement>;
}

const SwatchContent = ({
  children,
  flat,
  Icon,
  mediaStyle,
  selected,
  transparencyBackdrop,
  unavailable,
}: SwatchContentProps) => (
  <>
    {/* Behind the fill on purpose: a translucent fill has to composite over it. */}
    {transparencyBackdrop ? (
      <span aria-hidden="true" className="patternmode-swatch__backdrop" />
    ) : null}
    <span aria-hidden="true" className="patternmode-swatch__fill" />
    {children !== undefined && children !== null ? (
      <span className="patternmode-swatch__media" style={mediaStyle}>
        {children}
      </span>
    ) : null}
    {flat ? null : <span aria-hidden="true" className="patternmode-swatch__scrim" />}
    {selected && Icon ? (
      <span className="patternmode-swatch__icon">
        <Icon aria-hidden="true" focusable="false" />
      </span>
    ) : null}
    {unavailable ? <span aria-hidden="true" className="patternmode-swatch__slash" /> : null}
  </>
);

const getSwatchFill = ({
  background,
  blend,
  color,
  colors,
  density,
  gravity,
  texture,
}: Pick<
  SwatchProps,
  "background" | "blend" | "color" | "colors" | "density" | "gravity" | "texture"
>) => {
  const colorsBackground = getSwatchColorsBackground(colors, blend);

  const atmosphereBackground =
    texture === "atmosphere"
      ? getSwatchAtmosphereBackground(colors, { density, gravity })
      : undefined;

  return {
    colorsBackground,
    fill: background ?? atmosphereBackground ?? colorsBackground ?? color,
  };
};

const getSwatchTone = ({
  background,
  color,
  colorsBackground,
  isLight,
}: {
  background: SwatchProps["background"];
  color: SwatchProps["color"];
  colorsBackground: string | undefined;
  isLight: SwatchProps["isLight"];
}) => {
  if (isLight !== undefined) {
    return isLight ? "light" : "dark";
  }

  const hasColor = color !== undefined && color !== "";
  const hasBackground = background !== undefined && background !== "";

  const hasColorsBackground = colorsBackground !== undefined && colorsBackground !== "";

  /* Only a plain `color` is analysed. A color `isLightColor` cannot parse
     (`var()`, `color-mix()`, most named colors) is an unknown tone, and an
     unknown tone renders dark, like every `background` and `colors` fill:
     pass `isLight` to say otherwise. */
  if (hasColor && !hasBackground && !hasColorsBackground && isLightColor(color) === true) {
    return "light";
  }

  return "dark";
};

const getSwatchDataProps = ({
  edge,
  flat,
  lightTone,
  raised,
  selected,
  variant,
  showRing,
  size,
  transparencyBackdrop,
  unavailable,
}: {
  edge: boolean;
  flat: boolean;
  lightTone: "dark" | "light";
  raised: boolean;
  selected: boolean;
  variant: SwatchProps["variant"];
  showRing: boolean;
  size: SwatchProps["size"];
  transparencyBackdrop: boolean;
  unavailable: boolean;
}) => ({
  "data-edge": edge ? "true" : undefined,
  "data-flat": flat ? "true" : undefined,
  "data-raised": raised ? "true" : undefined,
  "data-selected": selected ? "true" : undefined,
  "data-show-ring": showRing ? "true" : "false",
  "data-size": size,
  "data-slot": "swatch",
  "data-tone": lightTone,
  "data-transparency-backdrop": transparencyBackdrop ? "true" : undefined,
  "data-unavailable": unavailable ? "true" : undefined,
  "data-variant": variant,
});

const RemovableSwatch = ({
  ariaLabel,
  children,
  className,
  dataProps,
  onRemove,
  removeLabel,
  rootStyle,
  props,
}: RemovableSwatchProps) => {
  const handleRemove = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onRemove();
  };

  return (
    <fieldset
      {...props}
      {...dataProps}
      aria-label={ariaLabel}
      className={joinClassNames("patternmode-swatch", className)}
      style={rootStyle}
    >
      {children}
      <button
        aria-label={removeLabel}
        className="patternmode-swatch__remove"
        onClick={handleRemove}
        type="button"
      >
        <svg aria-hidden="true" fill="none" viewBox="0 0 20 20">
          <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
        </svg>
      </button>
    </fieldset>
  );
};

interface SwatchElementProps {
  ariaLabel: string | undefined;
  className: string | undefined;
  content: ReactNode;
  dataProps: ReturnType<typeof getSwatchDataProps>;
  props: HTMLAttributes<HTMLElement>;
  render: useRender.RenderProp | undefined;
  rootStyle: SwatchRootStyle;
}

// Renders the swatch through `render` (or a default `<figure>`) via Base UI's
// `useRender`. Isolated into its own component so the `useRender` hook is
// always called unconditionally, regardless of which branch `Swatch` takes.
const SwatchElement = ({
  ariaLabel,
  className,
  content,
  dataProps,
  props,
  render,
  rootStyle,
}: SwatchElementProps) =>
  useRender({
    defaultTagName: "figure",
    props: {
      ...props,
      ...dataProps,
      "aria-label": ariaLabel,
      children: content,
      className: joinClassNames("patternmode-swatch", className),
      style: rootStyle,
    },
    render,
  });

const warnOnRenderChildren = (render: useRender.RenderProp) => {
  if (!isValidElement<{ children?: ReactNode }>(render)) {
    return;
  }

  const { props } = render;

  if (props.children !== undefined && props.children !== null) {
    console.warn(
      "Swatch `render` element has its own children, which override the swatch fill layers. " +
        "Keep the `render` element childless and pass swatch content as `<Swatch>…</Swatch>` children.",
    );
  }
};

export const Swatch = ({
  "aria-label": ariaLabel,
  background,
  blend = "step",
  children,
  className,
  color,
  colors,
  density,
  edge = false,
  flat = false,
  gravity,
  icon: Icon,
  isLight,
  objectFit,
  objectPosition,
  onRemove,
  raised = false,
  removeLabel,
  render,
  selected = false,
  variant = "circle",
  showRing = true,
  size = "base",
  style,
  texture,
  transparencyBackdrop = false,
  unavailable = false,
  ...props
}: SwatchProps) => {
  const { colorsBackground, fill } = getSwatchFill({
    background,
    blend,
    color,
    colors,
    density,
    gravity,
    texture,
  });

  const lightTone = getSwatchTone({
    background,
    color,
    colorsBackground,
    isLight,
  });

  const resolvedRemoveLabel =
    removeLabel ?? (ariaLabel !== undefined && ariaLabel !== "" ? `Remove ${ariaLabel}` : "Remove");

  const rootStyle: SwatchRootStyle = {
    ...getSwatchSizeVariableStyle(size),
    "--patternmode-swatch-fill": fill,
    ...style,
  };

  const mediaStyle: CSSProperties = getObjectSizingStyle({
    fit: objectFit,
    position: objectPosition,
  });

  const dataProps = getSwatchDataProps({
    edge,
    flat,
    lightTone,
    raised,
    selected,
    showRing,
    size,
    transparencyBackdrop,
    unavailable,
    variant,
  });

  const swatchContent = (
    <SwatchContent
      flat={flat}
      Icon={Icon}
      mediaStyle={mediaStyle}
      selected={selected}
      transparencyBackdrop={transparencyBackdrop}
      unavailable={unavailable}
    >
      {render ? undefined : children}
    </SwatchContent>
  );

  if (render !== undefined) {
    if (onRemove !== undefined) {
      throw new Error(
        "Swatch `onRemove` cannot be combined with `render`: the remove affordance cannot be composed into a rendered element. Wrap a default Swatch instead.",
      );
    }

    warnOnRenderChildren(render);

    // In `render` mode the swatch fill layers and the consumer's content are
    // composed side by side inside the rendered element (matching the old
    // Slot + Slottable behaviour), so children render unwrapped rather than
    // inside the media frame.
    return (
      <SwatchElement
        ariaLabel={ariaLabel}
        className={className}
        content={
          <>
            {swatchContent}
            {children}
          </>
        }
        dataProps={dataProps}
        props={props}
        render={render}
        rootStyle={rootStyle}
      />
    );
  }

  if (onRemove !== undefined) {
    return (
      <RemovableSwatch
        ariaLabel={ariaLabel}
        className={className}
        dataProps={dataProps}
        onRemove={onRemove}
        props={props}
        removeLabel={resolvedRemoveLabel}
        rootStyle={rootStyle}
      >
        {swatchContent}
      </RemovableSwatch>
    );
  }

  return (
    <SwatchElement
      ariaLabel={ariaLabel}
      className={className}
      content={swatchContent}
      dataProps={dataProps}
      props={props}
      render={undefined}
      rootStyle={rootStyle}
    />
  );
};
