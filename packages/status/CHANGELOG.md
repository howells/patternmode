# @patternmode/status

## 1.1.0

### Minor Changes

- ce95561: Status no longer needs `motion`: the peer dependency is removed. The border arc animates with a CSS transition that follows the `motion` prop and reduced motion, and the fill sweep writes its path without re-rendering on every frame.

  - `size` is written inline only when passed, so a consumer's stylesheet can set `--patternmode-status-size`.

### Patch Changes

- Updated dependencies [ce95561]
  - @patternmode/system@1.1.0

## 1.0.0

### Major Changes

- d960b32: `StatusMark` follows the reduced-motion setting live through `@howells/motion/react`'s `usePrefersReducedMotion`. Motion's `useReducedMotion` read it once, so a mark mounted before the setting changed kept animating.

  - **Breaking:** removed the `STATUS_MARK_STATUSES` and `StatusMarkStatus` aliases. Use `STATUS_MARK_PROGRESS_STEPS` and `StatusMarkProgressStep`.
  - `size` is typed as `PatternmodeSize` from `@patternmode/system`; the accepted tokens are unchanged.

### Patch Changes

- d960b32: Author each stylesheet with Tailwind v4 `@apply` against the theme, like the other packages. Class names, `data-*` selectors and `--patternmode-*` properties are unchanged, and the compiled `styles.css` resolves to the same declarations, with these exceptions:

  - Deck and Status now declare `@layer theme, base, components, utilities;` before their rules. If their stylesheet loaded before the app declared its own layer order, `components` was registered ahead of `theme` and `base`, so the app's base reset outranked these rules. `components` now always sorts after them.
  - Status (the track tint) and Briolette (the facet seam) use `color-mix()`. The compiled sheet now carries a fallback for browsers without `color-mix()`: the track draws in the mark's colour and the seam in the seam colour, where those browsers previously dropped the declaration. Browsers with `color-mix()` are unaffected.
  - Halo and Briolette read the gap and value font size from the host's Tailwind theme (`--spacing`, `--text-xs`), and Halo's arc handle stroke from `--color-white`, falling back to the previous values when the theme does not define them.

  The shadcn registry items for Deck, Halo, Briolette, Status and Verge ship `styles.css` as a file, which needs Tailwind CSS v4 to compile. Thumbnail is not a registry item.

- Updated dependencies [d960b32]
- Updated dependencies [d960b32]
- Updated dependencies [d960b32]
  - @howells/motion@1.0.0
  - @patternmode/system@1.0.0

## 0.4.7

### Patch Changes

- e8d30a9: Null and zero marks are now visible. They were drawn in the track colour, which measured about 1.2:1 against the page, so an empty mark all but disappeared. They now draw in the mark's own colour, at the same contrast as the rest of the mark (4.6:1 for the default muted grey on white). Null stays a dashed ring. Zero is a thin solid outline, lighter than a full border ring, so it still reads as empty and stays distinct from both null and complete. `trackColor` now only styles the track behind partial progress.
- Updated dependencies [e8d30a9]
  - @patternmode/system@0.8.1

## 0.4.6

### Patch Changes

- 003f64e: A mark now always draws in its own colour. The arc and fill use `currentColor`, which was taken from the mark's root `<span>`, so a host rule meant for a nearby label, such as `.legend-item span { color: … }`, repainted the mark in label ink. A selected mark could turn near-black instead of its tone. The colour is now resolved on the mark's SVG, so only `color`, `tone` and `--patternmode-status-color` decide it.

## 0.4.5

### Patch Changes

- Updated dependencies
  - @patternmode/system@0.8.0

## 0.4.4

### Patch Changes

- Rebuild the component packages with current native TypeScript 7, tsdown, and CSS tooling. Public exports and component behavior are preserved.
- Updated dependencies
  - @howells/motion@0.2.1
  - @patternmode/system@0.7.2

## 0.4.3

### Patch Changes

- 5dde69f: Accept Motion versions from 12.40.0 onward instead of blocking newer majors at installation. The development workspace now exercises Motion 13. Consumers need no API migration.

## 0.4.2

### Patch Changes

- Updated dependencies
  - @patternmode/system@0.7.1

## 0.4.1

### Patch Changes

- d419a31: `data-testid` no longer ships in the rendered DOM; `data-slot` is the hook.

  Five packages emitted test hooks into every consumer's production markup. In halo, scrollframe and tags the attribute sat directly beside a `data-slot` carrying the same value, so it was pure duplication. In briolette and status there was no slot at all, so those elements now gain the `data-slot` they should always have had: `briolette-sphere`, `status-mark-fill`, `status-mark-border`, `status-mark-fill-sweep`, `status-mark-null`.

  ScrollFrame's fade parts lose `data-testid="scrollframe-fade-<axis>-<edge>"`, which only ever restated the `data-axis` and `data-edge` attributes they already carry — query those instead.

  **If you select any of these in your own tests, switch to `data-slot`.** It is the documented convention across this catalog and the one to rely on. `@patternmode/tags` is the single case with no direct replacement: the selected-tag scroll region passed its hook through to `ScrollFrame`, which sets its own `data-slot` after spreading consumer props, so the value never survived to the DOM. Target `.patternmode-tag-selector__scroll`, which is part of the published styling contract.

- Updated dependencies
  - @patternmode/system@0.7.0

## 0.4.0

### Major Changes

- bfd41cb: `motion` is now a peer dependency, not a regular one.

  Shipping it as a regular dependency let a consumer end up with two copies of
  the animation library in one tree. The progress mark’s transitions are motion-driven. A duplicate copy is not a second
  instance of the same thing — React context does not cross the boundary, so
  `LazyMotion` and `LayoutGroup` set up by one copy are invisible to components
  rendered against the other, and the failure is silent.

  **Migration: declare `motion` yourself.** Range `^12.40.0`. Every consumer in
  this estate already does, because the package importing patternmode imports
  motion too — so this is a version bump, not an install-graph change.

## 0.3.2

### Patch Changes

- Updated dependencies [c55e9be]
  - @patternmode/system@0.6.0

## 0.3.1

### Patch Changes

- Republish. The 0.3.0 tarball was cut with `npm publish`, which does not rewrite pnpm's `workspace:*` and `catalog:` protocols, so its manifest shipped `"@howells/motion": "workspace:*"`, `"@patternmode/system": "workspace:*"` and `"motion": "catalog:"` — unresolvable for anyone installing it. 0.3.0 is deprecated; this release carries the same code with a correct manifest.
- Updated dependencies [f7463da]
- Updated dependencies [f7463da]
- Updated dependencies [f7463da]
  - @patternmode/system@0.5.0
  - @howells/motion@0.2.0

## 0.3.0

### Minor Changes

- eda5188: Component CSS now reads the standard shadcn theme variable vocabulary instead of this project's earlier ad hoc token names. The previous hex defaults are preserved as fallback values on every `var(...)` reference, so nothing renders differently out of the box — only the custom property names that drive the look changed.

  | Old name         | New name             |
  | ---------------- | -------------------- |
  | `--ink`          | `--foreground`       |
  | `--muted`        | `--muted-foreground` |
  | `--accent`       | `--ring`             |
  | `--accent-soft`  | `--accent`           |
  | `--surface`      | `--card`             |
  | `--surface-soft` | `--muted`            |
  | `--border-soft`  | `--border-subtle`    |
  | `--quiet`        | `--muted-foreground` |

  Consumers who set any of the old custom properties (`--ink`, `--muted`, `--accent`, `--surface`, `--surface-soft`, `--border-soft`, `--quiet`) to theme these components must migrate to the new names above. Consumers already using shadcn's own theme variables (`--foreground`, `--muted-foreground`, `--ring`, `--accent`, `--card`, `--muted`, `--border-subtle`) will now pick these components up automatically with no changes required.

- a1e43f1: `StatusMark` now reads correctly on a dark ground.

  The inactive track was tinted toward a hardcoded `white`, which is only right while the mark sits on white. On a dark ground that track resolved to near-white and outshone the arc, so every mark read as full whatever its progress — the component was effectively unusable in dark mode without passing `trackColor` to every instance.

  The ground is now a custom property, `--patternmode-status-surface`, and one formula derives the track for all three tones:

  ```css
  --patternmode-status-surface: var(--background, white);
  --patternmode-status-track: color-mix(
    in oklch,
    var(--patternmode-status-color) 12%,
    var(--patternmode-status-surface)
  );
  ```

  - A themed UI needs no wiring: the surface resolves from the shadcn `--background` canvas token, so light and dark are both correct.
  - An unthemed light UI is unchanged — the fallback is still `white`.
  - Any other UI can set `--patternmode-status-surface` directly, and a mark on a raised surface can point it at that surface (`--patternmode-status-surface: var(--card)`).

  The `trackColor` prop still overrides everything, per instance.

  One default moves: the `neutral` tone's track was the literal `oklch(0.9 0.012 88)` and is now derived like the others, resolving to `oklch(0.904 0.006 92)` on white — the same pale grey to the eye (lightness within 0.004), slightly less chroma. Note that `neutral`'s _arc_ colour remains a fixed dark default, so a dark UI using `neutral` should still set `--patternmode-status-color` (or `color`) itself.

### Patch Changes

- Updated dependencies [c105cb1]
  - @patternmode/system@0.4.1

## 0.2.2

### Patch Changes

- 9902338: Treat `NaN` `value` input as unknown progress (`status="null"`) instead of
  snapping it to the known-zero Empty step.
- Updated dependencies [f35ca73]
- Updated dependencies [094bdf0]
  - @patternmode/system@0.4.0

## 0.2.1

### Patch Changes

- b8e0048: Consume the shared `@howells/motion` tokens instead of locally duplicated spring
  and easing values, so motion feel stays consistent across the catalog. No public
  API or behavior change: aperto drops its hand-copied token file, status reuses
  `easings.snappy`/`easings.smooth`, and stacksheet sources `snappy`/`subtle` from
  the shared springs while keeping its intentional `stiff` damping fork.
- Updated dependencies [2aa9530]
- Updated dependencies [b8e0048]
  - @patternmode/system@0.3.0
  - @howells/motion@0.1.0

## 0.2.0

### Minor Changes

- 4e959ec: Add animated StatusMark primitives for discrete scaled and symbolic statuses, with default fill and border layers plus optional per-instance colors.

## 0.1.0

### Minor Changes

- Add animated `StatusMark` primitives for discrete scaled and symbolic statuses.
