# @patternmode/parquet

## 0.3.1

### Patch Changes

- d20542a: A change of leading colour now fades between colours instead of switching at once.

## 0.3.0

### Minor Changes

- ce95561: - **Breaking:** removed `ParquetTile.id`. Tiles are keyed by position.
  - **Breaking:** an `aspectRatio` that is not a finite number above 0 now throws a `RangeError` instead of producing an empty or broken mosaic.
  - A strip that collapses through floating-point drift still produces a rect for every tile.

### Patch Changes

- Updated dependencies [ce95561]
  - @patternmode/system@1.1.0

## 0.2.0

### Minor Changes

- d960b32: A tile can set `isLight` to override the tone analysis. A tile color the analysis cannot parse (`var()`, `color-mix()`, most named colors) still renders as not light, as before; set `isLight` when such a tile is light. Tiles with 4- or 8-digit hex now get a tone from their channels.

### Patch Changes

- Updated dependencies [d960b32]
  - @patternmode/system@1.0.0

## 0.1.10

### Patch Changes

- e8d30a9: Pick up the retuned `isLightColor` from `@patternmode/system`. On mid-tone colours, roughly OKLCH lightness 0.56 to 0.62, the Swatch selected icon and the Parquet light-tile flag now choose dark ink, which has more contrast there than white.
- Updated dependencies [e8d30a9]
  - @patternmode/system@0.8.1

## 0.1.9

### Patch Changes

- e1ab95a: Make the built-in tile labels legible: they now use solid ink at 11px instead of a translucent 10px name over a further-dimmed 9px percentage, which measured as low as 2.2:1 on mid-tone tiles. On touch screens, which have no hover to reveal them, the labels are now always shown.

  With `showLabels`, each labelled tile is now a tab stop. Keyboard focus reveals its label, and screen readers hear the tile as an image named by its label and share, such as "Terracotta, 42%". Before, the stylesheet revealed labels on focus, but no tile could take focus. The focus ring is drawn inside the tile, in the theme ring with a light band within it, so it shows on any tile colour. The README and the `showLabels` doc comment now describe what happens: labels show on hover, on keyboard focus, and always on touch screens. They used to say hover only.

## 0.1.8

### Patch Changes

- Updated dependencies
  - @patternmode/system@0.8.0

## 0.1.7

### Patch Changes

- Rebuild the component packages with current native TypeScript 7, tsdown, and CSS tooling. Public exports and component behavior are preserved.
- Updated dependencies
  - @patternmode/system@0.7.2

## 0.1.6

### Patch Changes

- Updated dependencies
  - @patternmode/system@0.7.1

## 0.1.5

### Patch Changes

- 0312577: Component styles now sit in `@layer components` instead of shipping layerless, so a consumer can override them.

  Both packages emitted their rules outside every cascade layer — 51 style rules in aperto, 12 in parquet, counted by brace depth in the published `dist/styles.css`. A layerless declaration outranks every rule in a named layer regardless of specificity, so a consumer's own Tailwind utility lost to the component rule no matter what they tried, and no amount of extra specificity on their side would have helped. This is the same defect stacksheet carried until 2.0.4.

  Both stylesheets now declare `@layer theme, base, components, utilities;` before `@reference` — the position is load-bearing, because a layer is registered the first time it is seen and a later statement cannot move one that already exists — and wrap their rules in `@layer components`.

  Measured rather than assumed. In a browser, a `.rounded-none` rule in `@layer utilities` now overrides `.patternmode-parquet`'s radius (8px → 0px); against a layerless rule of identical specificity the same utility loses and the radius stays 8px. Rule counts across the change went 103 → 104 and 26 → 27, the single added brace, so nothing moved or was dropped, and aperto's `@media (max-width: 560px)` block is confirmed still inside the layer and still parsing in the page.

- Updated dependencies
  - @patternmode/system@0.7.0

## 0.1.4

### Patch Changes

- c55e9be: Require `@instruments/colorscope@^3.17.0`, and delete the workaround it makes dead

  colorscope below 3.17.0 assumed its HSL inputs were already in range. They were
  not always, and it did not say so: an unwrapped hue fell straight through
  `hslToRgb`'s `< 60`/`< 120` sector chain into the final 300–360 branch, and a
  negative saturation was used as-is. Both returned a confidently wrong colour with
  no error and no malformed output — `hsl(400, 100%, 40%)`, which is `hsl(40)`, an
  orange, came back a darker magenta. 3.17.0 fixes it at the root: hue wraps,
  saturation and lightness clamp, non-finite throws.
  - **swatch, briolette, halo** raise the colorscope peer floor to `^3.17.0`. This
    is breaking: a consumer resolving an older colorscope no longer satisfies the
    peer.
  - **halo** deletes its own hue-normalizing, 0–100-clamping wrapper around
    `hslToHex`. It existed only to patch this defect, and the guarantee now lives in
    the library. `hslToHex` is still exported and still behaves identically; the
    existing `hslToHex(720, 200, -20) === "#000000"` test passes either way, which
    is what proved the deletion safe. Two other repos had independently written the
    same wrapper — the fix was one layer down, not a shared helper.
  - **system** raises its colorscope floor. This is the package where the defect was
    actually live: `isLightColor` accepts any CSS colour string a consumer passes
    and hands `hsl()` channels straight to `hslToRgb` unguarded, and its result
    drives `data-tone`. It needed no defensive code, only the floor.
  - **parquet** drops `@instruments/colorscope` entirely. It has not imported it
    since moving to `@patternmode/system`'s `isLightColor`; the dependency was
    vestigial. Its README no longer claims contrast is computed "via colorscope"
    when the route is indirect.

  `system` keeps colorscope as a regular dependency rather than moving it to a peer.
  A peer there would force colorscope onto every consumer of stacksheet,
  scrollframe, tags, deck and status — packages that import only `joinClassNames`
  and sizing helpers and never touch colour. colorscope is pure functions, so a
  duplicated copy is wasteful rather than incorrect, unlike a React context; and
  with the floor at `^3.17.0` every version it can resolve carries the fix. The
  proper fix is to split the colour helpers out of `system`, which is a larger
  change than this one.

- Updated dependencies [c55e9be]
  - @patternmode/system@0.6.0

## 0.1.3

### Patch Changes

- f7463da: Align the `@instruments/colorscope` dependency range to `^3.7.1` repo-wide (matches
  the resolved version; fixes the workspace range-consistency check).
- Updated dependencies [f7463da]
- Updated dependencies [f7463da]
  - @patternmode/system@0.5.0

## 0.1.2

### Patch Changes

- Updated dependencies [c105cb1]
  - @patternmode/system@0.4.1

## 0.1.1

### Patch Changes

- f35ca73: Add a shared **Distribution Normalization** to `@patternmode/system`: `sanitizeWeight`,
  `deriveDistribution` (sanitized weights, total, and unrounded percentages), and
  `isLightColor` (the perceptual OKLab contrast decision, owning the single lightness
  threshold). Parquet and Swatch's Distribution Bar now derive their total, percentages,
  and light treatment through this one module instead of each re-implementing the math, so
  the same weighted color reads the same way in one and two dimensions.

  Zero-weight handling stays caller policy: Parquet drops zero-weight Tiles, while a
  Distribution Bar keeps an identity-bearing Distribution Segment at zero width. No public
  API or behavior change for either consumer. `@patternmode/system` now depends on
  `@instruments/colorscope` for the lightness math.

- Updated dependencies [f35ca73]
- Updated dependencies [094bdf0]
  - @patternmode/system@0.4.0

## 0.1.0

### Minor Changes

- 2aa9530: Add `@patternmode/parquet`: a controlled, proportional color mosaic. Each tile's
  area encodes its weight via a squarified treemap, and the layout re-tiles and
  morphs (largest weight always holds the first slot) whenever the palette
  changes — the two-dimensional, read-only counterpart to Swatch's
  `DistributionBar`. Labels are contrast-aware via colorscope, with a `renderTile`
  override.

  Introduces a shared `WeightedColorSegment` (`{ color, value, label? }`) in
  `@patternmode/system` that both Parquet tiles and Swatch distribution segments
  build on; `DistributionBarSegment` now extends it (a non-breaking change).

### Patch Changes

- Updated dependencies [2aa9530]
  - @patternmode/system@0.3.0
