# @patternmode/system

## 1.1.0

### Minor Changes

- ce95561: - New `assignRef(ref, value)` helper, with its `AssignableRef` type, for components that merge a forwarded ref with their own.
  - `getSizeVariableStyle` accepts the extended size scale as well as the base one.
  - `isLightColor` and `getColorLightness` now live with the other colour helpers. Their exports are unchanged. Malformed hex such as `#12` or `#ggg` now returns `null` instead of a guessed value.
  - The light/dark threshold moved from OKLab L 0.62 to 0.5637, the point where black and white text have equal WCAG contrast. Mid tones between the two values now get dark text.
  - The cache of gamut chroma limits is bounded at 4096 entries.

## 1.0.0

### Major Changes

- d960b32: `isLightColor` no longer guesses. It returns `null` for a color it cannot parse (other named colors, `hwb()`, `var()`, `color-mix()` …) instead of `false`, so the caller decides what an unknown tone means. It now also reads 4- and 8-digit hex, ignoring alpha as it already did for `rgb()`/`hsl()`.

  - **Breaking:** `isLightColor` returns `boolean | null`.
  - **Breaking:** removed `hexLightness`, which turned any non-hex string into lightness `0`. Use `getColorLightness` (`number | null`) or `hexToOklab(hex)?.L`.
  - Added `getColorLightness`, the perceptual lightness behind `isLightColor`, or `null`.
  - `deriveDistribution` also returns `edges`: cumulative percentages, one more than there are weights, ending at exactly `100` (all `0` for an all-zero distribution).
  - Added `clamp` and `wrapHue`, the one copy of each for the catalog.
  - Added the extended size scale `PATTERNMODE_EXTENDED_SIZES`, `PATTERNMODE_EXTENDED_SIZE_VALUES` and `PatternmodeExtendedSize` (`2xs` … `7xl`), shared by Swatch and ChannelSlider.
  - `toCssSize` returns `string` when given a defined size.

## 0.8.1

### Patch Changes

- e8d30a9: `isLightColor` now flips at the point where black and white text have equal contrast, OKLCH lightness 0.564, instead of 0.62. Mid tones between the two, such as `#808080`, used to be called dark, so they got white text at lower contrast than black would have had: 3.9:1 instead of 5.3:1. Every colour now gets whichever text colour actually reads better, and that choice never drops below 4.58:1. A unit test pins the boundary at `#757575` and `#767676` and checks every sRGB grey.

## 0.8.0

### Minor Changes

- Own the small colour maths layer within Patternmode and remove the required
  ColorScope peer dependency. Consumers no longer need ColorScope to install these
  components. Halo's `hslToHex` export, contrast decisions and Briolette's
  hue-preserving gamut fitting retain their existing behaviour.

## 0.7.2

### Patch Changes

- Rebuild the component packages with current native TypeScript 7, tsdown, and CSS tooling. Public exports and component behavior are preserved.

## 0.7.1

### Patch Changes

- Accept any colorscope from 3.17.0 up, rather than naming each major.

  The peer was `^3.17.0 || ^4.0.0`, so a consumer on colorscope 7 could not
  install these packages without a resolver putting a second, older copy of
  colorscope in the tree beside the one it actually uses. That is what happened
  in Samplize, which is on 7.0.0, and it blocked adoption of both `swatch` and
  `parquet` - the latter declares no colorscope peer of its own but reaches it
  through `system`.

  Naming each major means this range goes stale on every colorscope release and
  gets fixed after it has already cost someone a day. It was last widened for
  colorscope 4 in #2. The four packages between them import five functions -
  `hexLightness`, `hslToRgb`, `rgbToOklab`, `hslToHex`, `hexToOklab`,
  `oklabDistance` from `/math`, `hexToRgb`, `rgbToHex`, `oklabToHex`,
  `oklchToOklab` from `/convert`, and `fitOklabToSrgbGamut` from `/embedding` -
  and every one of those has the same signature in 7.0.0 as in 4.0.0, checked
  declaration by declaration. None of them touch `/match`, which is where
  colorscope 7's breaking change lives - and `/match` is precisely the submodule
  Samplize's own catalogue depends on, for `perceptualBand` and `ProximityBand`.
  So an open range here and a pinned 7.0.0 there coexist by construction rather
  than by luck. Anyone later reaching a patternmode package into `/match` is
  giving that up, and should widen this range back to named majors when they do.

  So the range states the real contract: these are primitive colour conversions
  and they have not moved since 3.17.0. The dev dependency moves to `^7.0.0` in
  all four packages, so the suite runs against the version consumers are on
  rather than one three majors behind.

## 0.7.0

### Minor Changes

- Accept colorscope 4 alongside 3, and stop `system` bundling its own copy

  `@instruments/colorscope` 4.0.0 changes how colours are assigned to families:
  tans, oaks, corks and camels that used to be classified as orange are now
  brown or beige. None of these packages classify colours — they use `/math`,
  `/convert`, `/embedding` and `/extraction` only — so all four work unchanged
  on either major, and the peer ranges now say so.

  `@patternmode/system` carried colorscope as a regular dependency rather than a
  peer, so it floated its own private copy regardless of what the host
  application pinned, with nothing in a lockfile diff to draw attention to it. A
  host on colorscope 4 was silently running colorscope 3 inside `system`. It is
  now a peer dependency, matching how `swatch`, `halo` and `briolette` already
  declared it.

  Hosts must provide `@instruments/colorscope` themselves. Every current
  consumer already does.

## 0.6.0

### Minor Changes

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

## 0.5.0

### Minor Changes

- f7463da: Remove the never-consumed responsive-class API. `BREAKPOINT_VALUES`, `BREAKPOINTS`,
  `Breakpoint`, `ResponsiveMode`, `ResponsiveValue`, `SCREEN_PREFIX`, `CONTAINER_PREFIX`,
  `isResponsiveValue`, `getBreakpointPrefix`, `getResponsiveClasses`, and
  `pushResponsiveClasses` had zero importers across every package and app — a Tailwind
  responsive-class helper that shipped but was never wired into any primitive. Deleting it
  trims the public surface of this 0.x package to what is actually used
  (`joinClassNames`, `toCssSize`, the size tokens, object sizing, and the weighted
  distribution module remain unchanged).

### Patch Changes

- f7463da: Align the `@instruments/colorscope` dependency range to `^3.7.1` repo-wide (matches
  the resolved version; fixes the workspace range-consistency check).

## 0.4.1

### Patch Changes

- c105cb1: Replace regex named capture groups with indexed groups so vendored copies compile under consumer TypeScript configs targeting ES2017 (named groups require ES2018+). No behavior change.

## 0.4.0

### Minor Changes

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

### Patch Changes

- 094bdf0: Constrain `isResponsiveValue`'s generic to `number | string` so arbitrary
  object values can no longer be misclassified as responsive breakpoint maps,
  and declare `"sideEffects": false` for better tree-shaking.

  `isLightColor` now parses `rgb()`/`rgba()` (comma and space syntax),
  `hsl()`/`hsla()`, `oklab()`/`oklch()` (via the leading L channel), and the
  named colors `white`, `black`, and `transparent`, all through the same
  perceptual OKLab lightness threshold. Unknown formats still read as dark.

## 0.3.0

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

## 0.2.3

### Patch Changes

- Align public package documentation, lint configuration, and React 19 release metadata.

## 0.2.2

### Patch Changes

- Switch package linting and formatting to the `@howells/lint` Ox lane.

## 0.2.1

### Patch Changes

- Configure `@howells/lint` across the monorepo, adopt Biome presets, and reformat source with 2-space indentation.

## 0.2.0

### Minor Changes

- 0e5ada8: Add shared Patternmode sizing, responsive, object sizing, and class composition utilities, then reuse them across component packages.
