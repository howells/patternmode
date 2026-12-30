import { catalogue } from "@/lib/catalogue";

export interface BentoTile {
  size: "big" | "small" | "wide";
  slug: string;
}

/**
 * The bento's reading order and each tile's size: the two flagships first
 * and largest, then the rest packed four to a row.
 */
export const ALL_TILES: readonly BentoTile[] = [
  { size: "big", slug: "stacksheet" },
  { size: "big", slug: "datagrid" },
  { size: "wide", slug: "filters" },
  { size: "small", slug: "swatch" },
  { size: "small", slug: "status" },
  { size: "small", slug: "scrollframe" },
  { size: "small", slug: "imageregion" },
  { size: "small", slug: "verge" },
  { size: "small", slug: "thumbnail" },
  { size: "small", slug: "deck" },
  { size: "small", slug: "parquet" },
  { size: "small", slug: "halo" },
  { size: "small", slug: "channel" },
  { size: "small", slug: "aperto" },
  { size: "small", slug: "briolette" },
  { size: "wide", slug: "tags" },
];

const missing = catalogue.filter((entry) => !ALL_TILES.some((tile) => tile.slug === entry.slug));

if (missing.length > 0) {
  throw new Error(`The bento has no tile for ${missing.map((entry) => entry.slug).join(", ")}`);
}

/** The two flagships, for Home. */
export const FLAGSHIP_TILES = ALL_TILES.filter((tile) => tile.size === "big");
