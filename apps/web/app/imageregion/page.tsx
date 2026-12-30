import type { ApiSection } from "@/components/docs-blocks";
import { ImageRegionDemo, ImageRegionVariants } from "@/components/image-region-demo";
import { PackageDocs } from "@/components/package-docs";
import { componentMetadata } from "@/lib/catalogue";

export const metadata = componentMetadata("imageregion");

const api: ApiSection[] = [
  {
    description:
      "Positions are fractions of the original image, measured from its top left. Multiply x and w by the image width, and y and h by its height, to get pixels.",
    name: "ImageRegion",
    props: [
      {
        description: "Accessible name for the photo control.",
        name: "label",
        type: "string",
      },
      {
        description:
          "The selected area, or null for the whole photo. Each edge must span at least 3% of the image.",
        name: "value",
        type: "{ x, y, w, h } | null",
      },
      {
        description:
          "Called once when a changed area is released, an edit ends or the area is cleared. Cancelled drags leave the selection alone.",
        name: "onCommit",
        type: "(area, action) => void",
      },
      {
        description:
          "An optional preview while editing. A cancelled edit sends back the starting area.",
        name: "onChange",
        type: "(area, action) => void",
      },
      {
        description:
          "A tap, click or Enter chooses a point. With this callback, arrows start an area and Enter samples the middle. Without it, Enter starts an area.",
        name: "onPoint",
        type: "({ x, y }) => void",
      },
      {
        defaultValue: "true",
        description:
          "Set to false to scroll the page over the photo while keeping taps and corner handles active.",
        name: "drawOnTouch",
        type: "boolean",
      },
      {
        defaultValue: '"fill"',
        description:
          'For a centred cover crop, pass fit="cover" and the original width divided by height as aspect.',
        name: "fit, aspect",
        type: '"fill" | "cover", number',
      },
      {
        description: "Ref to the photo button for returning keyboard focus.",
        name: "buttonRef",
        type: "Ref<HTMLButtonElement>",
      },
    ],
  },
];

const example = `"use client";

import { ImageRegion, type ImageRegionValue } from "@patternmode/thumbnail";
import "@patternmode/thumbnail/styles.css";
import { useState } from "react";

export function Photo({ src, alt }: { src: string; alt: string }) {
  const [area, setArea] = useState<ImageRegionValue | null>(null);

  return (
    <div style={{ position: "relative" }}>
      <img src={src} alt={alt} style={{ display: "block", width: "100%" }} />
      <ImageRegion
        label="Choose an area on the photo"
        value={area}
        onCommit={setArea}
      />
    </div>
  );
}`;

export default function ImageRegionPage() {
  return (
    <PackageDocs
      api={api}
      caption="Drag across the photo to choose an area. Drag inside to move it, or a corner to resize it. Click to choose a point."
      demo={<ImageRegionDemo />}
      example={example}
      installLead="ImageRegion comes with Thumbnail. Put it over the photo in a positioned frame sized to the image."
      plate="flush"
      slug="imageregion"
      touchCaption="Drag to choose an area. Drag inside to move it, or a corner to resize it. Tap to choose a point."
      variants={<ImageRegionVariants />}
    />
  );
}
