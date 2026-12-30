import Link from "next/link";

import { CatalogueDrawing } from "@/components/catalogue-previews";
import type { BentoTile } from "@/lib/bento";
import { findEntry } from "@/lib/catalogue";

import "./catalogue-bento.css";

/**
 * Packages as tiles on a quiet plate: the drawing, then the name and one
 * line. Big tiles say what the package does; the rest say it in a line.
 */
export const CatalogueBento = ({ tiles }: { tiles: readonly BentoTile[] }) => (
  <ul className="bento">
    {tiles.map(({ size, slug }) => {
      const entry = findEntry(slug);

      return (
        <li className="bento-tile" data-size={size} data-slug={slug} key={slug}>
          <Link className="bento-link" href={`/${slug}`}>
            <span aria-hidden="true" className="bento-figure">
              <CatalogueDrawing slug={slug} />
            </span>
            <span className="bento-caption">
              <span className="bento-name">{entry.name}</span>
              <span className="bento-line">
                {size === "big" ? entry.summary : entry.relatedLine}
              </span>
            </span>
          </Link>
        </li>
      );
    })}
  </ul>
);
