# @patternmode/scrollframe

## 2.0.11

### Patch Changes

- ce95561: Fixes from a codebase review.

  - **aperto:** a fading backdrop no longer blocks clicks on the page behind it. The shared-element flight starts from the media inside the trigger and reuses the decoded thumbnail frame instead of mounting a second `<video>`. Ref and context identities are stable across renders.
  - **briolette:** animation frames run only while something is moving, with none at all under reduced motion. A drag that ends on a facet no longer selects it.
  - **deck:** a controlled deck that wraps or jumps its `index` gets correct card keys. Negative indices are clamped. An exiting card no longer clears the reference to the live one.
  - **halo:** pointer positions account for a pad or ring that is scaled by CSS.
  - **scrollframe:** horizontal position reads correctly in right-to-left layouts. The frame re-measures when its content resizes. Text selection keeps extending while you drag.
  - **thumbnail:** `size` and `fit` are written inline only when passed, so a consumer's stylesheet can set them.

- Updated dependencies [ce95561]
  - @patternmode/system@1.1.0

## 2.0.10

### Patch Changes

- d960b32: Imports Base UI's `useRender` directly instead of through a local re-export copy. No change to the public API.
- d960b32: Author each stylesheet with Tailwind v4 `@apply` against the theme, like the other packages. Class names, `data-*` selectors and `--patternmode-*` properties are unchanged, and the compiled `styles.css` resolves to the same declarations, with these exceptions:

  - Swatch and ScrollFrame now declare `@layer theme, base, components, utilities;` before their rules. If their stylesheet loaded before the app declared its own layer order, `components` was registered ahead of `theme` and `base`, so the app's base reset outranked these rules. `components` now always sorts after them. Tags and Channel already declared it.
  - Tags (the trigger's focus halo and the search field's focus border) and ScrollFrame (the scrollbar thumb, and the control's background and border) use `color-mix()`. The compiled sheet now carries a fallback for browsers without `color-mix()`: the halo and border draw in the solid ring colour, the thumb in solid `currentColor`, and the control in the solid card and border colours, where those browsers previously dropped the declaration. Browsers with `color-mix()` are unaffected.
  - Spacing and font weight read the host's Tailwind theme (`--spacing`, `--font-weight-medium`), and Swatch's icon colour reads `--color-white`, falling back to the previous values when the theme does not define them.
  - Transitions are written as `transition-property`, `transition-duration` and `transition-timing-function` instead of the `transition` shorthand, so they no longer reset `transition-delay`. Nothing in these stylesheets sets a delay, so the delay is still 0s unless an app sets one.

  The shadcn registry items for Swatch, Tags and ScrollFrame now ship `styles.css` as a file, like Channel, which needs Tailwind CSS v4 to compile.

- Updated dependencies [d960b32]
- Updated dependencies [d960b32]
- Updated dependencies [d960b32]
  - @howells/motion@1.0.0
  - @patternmode/system@1.0.0

## 2.0.9

### Patch Changes

- Updated dependencies [e8d30a9]
  - @patternmode/system@0.8.1

## 2.0.8

### Patch Changes

- e1ab95a: Movement controls no longer lose keyboard focus, and their focus ring is visible.

  - When a focused Previous or Next control reaches its edge and hides (`auto`) or disables itself (`disabled`), focus moves to the opposite control, or to the viewport if there isn't one. Before, focus fell back to the top of the page.
  - The focus ring uses `--ring` instead of `--border`, which measured about 1.3:1 against the card.
  - On touch screens the controls' tap area grows to 44px without changing how they look.
  - The README now names `--card` as the default fade colour and lists the theme tokens the controls actually read.
  - The README and the package description now say ScrollFrame is built on Base UI. They said Radix, which it no longer uses.

## 2.0.7

### Patch Changes

- Updated dependencies
  - @patternmode/system@0.8.0

## 2.0.6

### Patch Changes

- f45a3e1: Update @base-ui/react and lucide-react to the latest release.

## 2.0.5

### Patch Changes

- Rebuild the component packages with current native TypeScript 7, tsdown, and CSS tooling. Public exports and component behavior are preserved.
- Updated dependencies
  - @howells/motion@0.2.1
  - @patternmode/system@0.7.2

## 2.0.4

### Patch Changes

- Updated dependencies
  - @patternmode/system@0.7.1

## 2.0.3

### Patch Changes

- d419a31: `data-testid` no longer ships in the rendered DOM; `data-slot` is the hook.

  Five packages emitted test hooks into every consumer's production markup. In halo, scrollframe and tags the attribute sat directly beside a `data-slot` carrying the same value, so it was pure duplication. In briolette and status there was no slot at all, so those elements now gain the `data-slot` they should always have had: `briolette-sphere`, `status-mark-fill`, `status-mark-border`, `status-mark-fill-sweep`, `status-mark-null`.

  ScrollFrame's fade parts lose `data-testid="scrollframe-fade-<axis>-<edge>"`, which only ever restated the `data-axis` and `data-edge` attributes they already carry — query those instead.

  **If you select any of these in your own tests, switch to `data-slot`.** It is the documented convention across this catalog and the one to rely on. `@patternmode/tags` is the single case with no direct replacement: the selected-tag scroll region passed its hook through to `ScrollFrame`, which sets its own `data-slot` after spreading consumer props, so the value never survived to the DOM. Target `.patternmode-tag-selector__scroll`, which is part of the published styling contract.

- Updated dependencies
  - @patternmode/system@0.7.0

## 2.0.2

### Patch Changes

- fb9ef78: Stop drag-scroll from killing clicks inside the frame.

  `ScrollFrame` took pointer capture on every `pointerdown` where a drag was
  possible — before knowing whether the user would drag at all. Capture retargets
  the whole gesture at the capturing element, including the compatibility
  `mouseup` and `click`. A click delivered to the scroll container never
  activates the element under the cursor, so **every link and button inside a
  drag-scrollable frame silently stopped working**: press, release, nothing
  happens, with nothing thrown and nothing prevented.

  Capture existed to keep a drag alive when the cursor leaves the frame. That is
  now done with window-level `pointermove`/`pointerup` listeners, which preserve
  event targeting and additionally fix a case capture never handled: a drag begun
  within the activation distance of an edge and pulled straight out, where the
  deciding move lands outside the element and the drag never starts.

  Also fixes a stale suppression flag. `suppressClick` was cleared only by a click
  arriving, so a drag that ended without producing one left it set and swallowed
  the next unrelated click in the frame. It now clears on a macrotask after the
  gesture ends — late enough for the trailing click, early enough that nothing
  else is affected.

  The existing tests missed all of this because they dispatch `click` directly at
  the target, which is precisely what a browser stops doing under capture. The new
  tests assert the contract instead: capture is never taken, a drag commits from
  moves that land outside the frame, and suppression does not outlive its gesture.

## 2.0.1

### Patch Changes

- Updated dependencies [c55e9be]
  - @patternmode/system@0.6.0

## 2.0.0

### Major Changes

- ae67cf0: Re-release the theme variable rename as a major.

  The move to shadcn's theme variable vocabulary was previously staged as a minor. It is a breaking change: its own notes tell consumers who set the old custom properties that they must migrate, and a consumer who themed ScrollFrame through `--surface` gets the package's built-in fallback instead once it lands.

  Shipping that on a minor meant any consumer on a `^1.0.0` caret absorbed it silently on their next install, for reasons unrelated to this package. That is the failure it is most important to avoid, so it ships as a major and consumers upgrade deliberately.

  ScrollFrame reads exactly two theme variables:

  | Old         | New                    |
  | ----------- | ---------------------- |
  | `--surface` | `--card`               |
  | `--border`  | `--border` (unchanged) |

  Old values are preserved as `var()` fallbacks, so nothing renders differently out of the box. Consumers already using shadcn's variables pick ScrollFrame up with no configuration.

## 1.1.1

### Patch Changes

- f7463da: Replace the local hand-rolled reduced-motion checks with the shared
  `prefersReducedMotion()` adapter from `@howells/motion`. ScrollFrame drops its
  `getReducedMotionPreference` helper and Briolette drops its internal
  `prefersReducedMotion`, so both now resolve the one-shot preference through one seam.
  Briolette's live reduced-motion media-query subscription inside `useIdleMotion` is
  unchanged — that is the reactive concept, not the one-shot check.
- Updated dependencies [f7463da]
- Updated dependencies [f7463da]
- Updated dependencies [f7463da]
  - @patternmode/system@0.5.0
  - @howells/motion@0.2.0

## 1.1.0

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

### Patch Changes

- Updated dependencies [c105cb1]
  - @patternmode/system@0.4.1

## 1.0.0

### Major Changes

- 5985325: Migrate from Radix UI to Base UI (`@base-ui/react`). Radix is in maintenance; Base UI is its successor. This also removes the Radix ScrollArea types that previously leaked into ScrollFrame's published `.d.ts`.

  **Breaking changes:**
  - **`asChild` → `render`** on movement controls (`ScrollFrame.Previous` / `ScrollFrame.Next`). Use Base UI's `render` prop; if you use its function form, spread every prop from the first argument (including `ref`).
  - **Scrollbar visibility is now CSS-driven.** Base UI's ScrollArea has no `type` prop, so the `scrollbars` modes are reimplemented with `keepMounted` plus CSS keyed on the scrollbar's `data-scrolling` / `data-hovering` state (Base UI keeps `data-scrolling` for ~500ms after a scroll stops, standing in for Radix's hide delay). `hidden` and `always` keep the plumbing mounted; `auto` and `hover` reveal on scroll / hover. If you restyle the scrollbar, target those data attributes.
  - **Viewport DOM change.** The Base UI viewport is a plain scrolling div with no Radix inner wrapper — selectors like `viewport > div` no longer apply. ScrollFrame still renders its own `.patternmode-scrollframe__content` wrapper.
  - **Prop types are now self-contained** (declared over the underlying `div` element) rather than extending Radix ScrollArea types, so no third-party types ship in the public API. `ScrollFrame.Corner` is now a thin wrapper rather than a direct Radix re-export.

## 0.3.0

### Minor Changes

- b2ae98e: Add `fadeMode="mask"` for scroll-edge fades over non-uniform backdrops.

  The default `"color"` mode paints a `fadeColor` gradient over the content,
  which only matches solid surfaces. In `"mask"` mode the viewport masks its own
  content at the scroll edges instead, so translucent, blurred, image, or tinted
  backdrops show through the fade. Masking keeps the measured behavior of
  painted fades — each edge's ramp collapses when that edge is rested against or
  unreachable, animated via registered `@property` transitions — and honors the
  existing `fades` edge config, `fadeSize`, both axes, and reduced motion.
  `ScrollFrame.Root` now also accepts `fadeMode` and `fades` so custom
  compositions can opt in; registered viewports handle the masking.

  Also fixes packaging: the `"use client"` directive now survives into
  `dist/index.mjs` (it previously lived on inner modules only, which tsdown
  drops), so the package imports cleanly from React Server Components.

### Patch Changes

- Updated dependencies [f35ca73]
- Updated dependencies [094bdf0]
  - @patternmode/system@0.4.0

## 0.2.3

### Patch Changes

- 8141b17: Make ScrollFrame overscroll containment axis-aware so horizontal-only frames do not block vertical page scroll chaining.
- Updated dependencies [2aa9530]
  - @patternmode/system@0.3.0

## 0.2.2

### Patch Changes

- Stop clipping the trailing edge of vertical (or horizontal) frames. `.patternmode-scrollframe__content` set `min-width: min-content` and `min-height: min-content` on both axes, so a non-shrinking child on the cross axis (e.g. a flex header label that doesn't truncate) widened the content box past the panel and clipped right-aligned content under the cross-axis `overflow: hidden`. Intrinsic sizing is now scoped to the scrollable axis only — vertical frames keep `min-height: min-content`, horizontal frames keep `min-width: min-content`, and the cross axis is free to shrink to the panel.

## 0.2.1

### Patch Changes

- Fix an unbounded render loop in ScrollFrame. `readEdgeState` allocated a fresh object on every measurement, so each ResizeObserver/scroll measurement forced a render even when the scroll metrics were unchanged — and because the observer fires on the very layout changes a render can cause, this could spin the renderer at 100% CPU (reproducible with an always-on, centered horizontal scrollbar). Edge-state updates now bail out when the measured metrics are identical.

## 0.2.0

### Minor Changes

- Align public package documentation, lint configuration, and React 19 release metadata.

### Patch Changes

- Updated dependencies
  - @patternmode/system@0.2.3

## 0.1.4

### Patch Changes

- Switch package linting and formatting to the `@howells/lint` Ox lane.
- Updated dependencies
  - @patternmode/system@0.2.2

## 0.1.3

### Patch Changes

- Configure `@howells/lint` across the monorepo, adopt Biome presets, and reformat source with 2-space indentation.
- Updated dependencies
  - @patternmode/system@0.2.1

## 0.1.2

### Patch Changes

- Add optional native drag scrolling with activation thresholds, ignored descendants, cursor states, and demo documentation.

## 0.1.1

### Patch Changes

- 0e5ada8: Add shared Patternmode sizing, responsive, object sizing, and class composition utilities, then reuse them across component packages.
- Updated dependencies [0e5ada8]
  - @patternmode/system@0.2.0
