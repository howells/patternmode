"use client";

import { ImageRegion, Thumbnail } from "@patternmode/thumbnail";
import type { ImagePoint, ImageRegionValue } from "@patternmode/thumbnail";
import Image from "next/image";
import { useState } from "react";

import { VariantCell, VariantsBlock } from "@/components/variant-cells";
import { getApertoImage } from "@/lib/aperto-media";

import "@patternmode/thumbnail/styles.css";
import "./image-region-demo.css";

const WIDTH = 1264;
const HEIGHT = 848;

const sunlight = {
  h: 288 / HEIGHT,
  w: 700 / WIDTH,
  x: 396 / WIDTH,
  y: 164 / HEIGHT,
};

const vase = { h: 0.35, w: 0.17, x: 0.3, y: 0.37 };
const light = { x: 0.53, y: 0.62 };

type Selection = ImagePoint | ImageRegionValue | null;

const readout = (selection: Selection) => {
  if (!selection) {
    return { label: "Whole photo", text: `${WIDTH} × ${HEIGHT}` };
  }

  const position = `${Math.round(selection.x * WIDTH)}, ${Math.round(selection.y * HEIGHT)}`;

  if ("w" in selection) {
    return {
      label: "Area",
      text: `${position} · ${Math.round(selection.w * WIDTH)} × ${Math.round(selection.h * HEIGHT)}`,
    };
  }

  return {
    label: "Point",
    text: `${Math.min(WIDTH - 1, Math.floor(selection.x * WIDTH))}, ${Math.min(HEIGHT - 1, Math.floor(selection.y * HEIGHT))}`,
  };
};

const Photo = ({
  id,
  initial,
  small = false,
}: {
  id: string;
  initial: Selection;
  small?: boolean;
}) => {
  const [selection, setSelection] = useState<Selection>(initial);
  const photo = getApertoImage(id);
  const area = selection && "w" in selection ? selection : null;
  const result = readout(selection);

  return (
    <div className="image-region-demo" data-small={small || undefined}>
      <div className="image-region-photo">
        <Thumbnail className="w-full" radius={8} size={null}>
          <Image
            alt={photo.alt}
            draggable={false}
            height={HEIGHT}
            sizes={small ? "208px" : "(max-width: 648px) calc(100vw - 48px), 600px"}
            src={photo.src}
            width={WIDTH}
          />
        </Thumbnail>
        <ImageRegion
          label={`Choose an area or point on ${photo.title}`}
          onCommit={setSelection}
          onPoint={setSelection}
          value={area}
        />
        {selection && !area ? (
          <span
            aria-hidden="true"
            className="image-region-point"
            style={{
              left: `clamp(9px, ${selection.x * 100}%, 100% - 9px)`,
              top: `clamp(9px, ${selection.y * 100}%, 100% - 9px)`,
            }}
          />
        ) : null}
      </div>
      {!small && (
        <div className="image-region-readout">
          <span>{result.label}</span>
          <span>{result.text}</span>
        </div>
      )}
    </div>
  );
};

export const ImageRegionDemo = () => <Photo id="concrete-room" initial={sunlight} />;

export const ImageRegionVariants = () => (
  <VariantsBlock
    id="image-region-variants"
    lead="An area, a point or neither. The marks stay the same in either theme."
  >
    <VariantCell code="value={null}" name="Nothing chosen">
      <Photo id="light-study" initial={null} small />
    </VariantCell>
    <VariantCell code="value={area}" name="Small area">
      <Photo id="earth-corridor" initial={vase} small />
    </VariantCell>
    <VariantCell code="onPoint={setPoint}" name="Point">
      <Photo id="rammed-light" initial={light} small />
    </VariantCell>
  </VariantsBlock>
);
