# @patternmode/aperto

## 4.0.1

### Patch Changes

- ce95561: Fixes from a codebase review.

  - **aperto:** a fading backdrop no longer blocks clicks on the page behind it. The shared-element flight starts from the media inside the trigger and reuses the decoded thumbnail frame instead of mounting a second `<video>`. Ref and context identities are stable across renders.
  - **briolette:** animation frames run only while something is moving, with none at all under reduced motion. A drag that ends on a facet no longer selects it.
  - **deck:** a controlled deck that wraps or jumps its `index` gets correct card keys. Negative indices are clamped. An exiting card no longer clears the reference to the live one.
  - **halo:** pointer positions account for a pad or ring that is scaled by CSS.
  - **scrollframe:** horizontal position reads correctly in right-to-left layouts. The frame re-measures when its content resizes. Text selection keeps extending while you drag.
  - **thumbnail:** `size` and `fit` are written inline only when passed, so a consumer's stylesheet can set them.

## 4.0.0

### Major Changes

- d960b32: Media Transitions now finish when the animation does. The transition clone used to finish on a timer that assumed 450ms whenever a transition had no `duration`, so the spring `bouncy` preset was cut mid-flight: the Expanded Media was revealed, or the clone removed, before the spring settled. The clone now finishes on Motion's animation-complete callback, including under reduced motion.

  `Aperto.Group` now tracks one explicit phase (closed, opening, open, closing) instead of several flags that could disagree. A controlled `index` is no longer written to internal state when navigating or opening.

  Breaking type changes:

  - The `MotionProp` type export is removed. Use `MotionPresetName | MotionVariants`.
  - `MotionVariants.backdrop` is removed. It was never applied: the overlay always uses its own gentle fade.

### Patch Changes

- d960b32: Motion fixes.

  - Swatch: a Distribution Bar boundary moved by key lands at once; the settle transition no longer lags a held arrow key.
  - Channel: the active thumb's core scales on a plain ease-out, without overshoot or delay.
  - Deck: a leaving card fades on a linear curve, not ease-in.
  - Tags and Aperto: hover styles apply only on devices that hover with a fine pointer, so a tap no longer leaves them stuck.

- Updated dependencies [d960b32]
- Updated dependencies [d960b32]
  - @howells/motion@1.0.0

## 3.0.6

### Patch Changes

- e8d30a9: Opening the lightbox now puts focus on the close button instead of "Previous media". Before, the first Enter after opening moved to another image. Close is the one control every lightbox has, and the arrow keys still change images from there. Focus stays trapped inside the lightbox and returns to the thumbnail that opened it. Custom compositions get the same behaviour from `Aperto.Close`, and `initialFocus` on the content still overrides it.

## 3.0.5

### Patch Changes

- e1ab95a: Keep the expanded view's controls legible on pale media. The close, previous and next buttons sat on a faint white disc with a 70% white icon, which measured 2.6:1 against a sunlit wall and dropped further on brighter images. They now sit on a dark disc and hold at least 3.5:1 even over pure white. The media counter's text is also stronger, up from 3.8:1 to above 4.5:1 over a light page.

  The caption in the expanded view now sits on its own plate. The title, description and counter used to float over the dimmed page, so page text, such as a code block, showed through between their lines. They now share a dark translucent plate with a blurred backdrop, matching the controls, and measure at least 9.2:1 on any page. The built-in `Aperto` and `Aperto.Group` wrap them in a new `data-slot="aperto-caption"` element, so a stylesheet that selects the title or counter as a direct child of `aperto-content` needs to allow for the wrapper. The README now has a Keyboard section.

## 3.0.4

### Patch Changes

- f45a3e1: Update @base-ui/react to the latest release.

## 3.0.3

### Patch Changes

- Rebuild the component packages with current native TypeScript 7, tsdown, and CSS tooling. Public exports and component behavior are preserved.
- Updated dependencies
  - @howells/motion@0.2.1

## 3.0.2

### Patch Changes

- 5dde69f: Accept Motion versions from 12.40.0 onward instead of blocking newer majors at installation. The development workspace now exercises Motion 13. Consumers need no API migration.

## 3.0.1

### Patch Changes

- 0312577: Component styles now sit in `@layer components` instead of shipping layerless, so a consumer can override them.

  Both packages emitted their rules outside every cascade layer — 51 style rules in aperto, 12 in parquet, counted by brace depth in the published `dist/styles.css`. A layerless declaration outranks every rule in a named layer regardless of specificity, so a consumer's own Tailwind utility lost to the component rule no matter what they tried, and no amount of extra specificity on their side would have helped. This is the same defect stacksheet carried until 2.0.4.

  Both stylesheets now declare `@layer theme, base, components, utilities;` before `@reference` — the position is load-bearing, because a layer is registered the first time it is seen and a later statement cannot move one that already exists — and wrap their rules in `@layer components`.

  Measured rather than assumed. In a browser, a `.rounded-none` rule in `@layer utilities` now overrides `.patternmode-parquet`'s radius (8px → 0px); against a layerless rule of identical specificity the same utility loses and the radius stays 8px. Rule counts across the change went 103 → 104 and 26 → 27, the single added brace, so nothing moved or was dropped, and aperto's `@media (max-width: 560px)` block is confirmed still inside the layer and still parsing in the page.

## 3.0.0

### Major Changes

- 474a001: `motion` is now a peer dependency, not a regular one.

  Shipping it as a regular dependency let a consumer end up with two copies of
  the animation library in one tree. This is the package it costs most: aperto’s shared-element transitions are exactly what a split `LayoutGroup` breaks, and they degrade to a hard cut with no error anywhere. A duplicate copy is not a second
  instance of the same thing — React context does not cross the boundary, so
  `LazyMotion` and `LayoutGroup` set up by one copy are invisible to components
  rendered against the other, and the failure is silent.

  **Migration: declare `motion` yourself.** Range `^12.40.0`. Every consumer in
  this estate already does, because the package importing patternmode imports
  motion too — so this is a version bump, not an install-graph change.

## 2.0.0

### Major Changes

- ae67cf0: `lucide-react` moves from a regular dependency to a **required peer dependency**.

  Aperto previously installed its own copy of `lucide-react`, so an app using Lucide directly shipped two copies of the icon library. Aperto now shares the host application's single instance.

  **Consumers must declare `lucide-react` themselves**, satisfying `^1.17.0`. pnpm 8+ and npm 7+ auto-install missing peers, so most installs will succeed without changes; Yarn will warn or fail. Apps already depending on `lucide-react` need no new dependency, only to confirm their version satisfies the range.

  This is released as a major because it transfers a dependency responsibility to consumers and changes which `lucide-react` version executes at runtime.

## 1.0.1

### Patch Changes

- Updated dependencies [f7463da]
  - @howells/motion@0.2.0

## 1.0.0

### Major Changes

- 5985325: Migrate from Radix UI to Base UI (`@base-ui/react`). Radix is in maintenance; Base UI is its successor. This also removes the Radix Dialog types that previously leaked into Aperto's published `.d.ts`.

  The public component names are unchanged — `Aperto.Overlay` is now backed by Base UI's Dialog `Backdrop`, and `Aperto.Content` by its `Popup`, but the compound API is the same.

  **Breaking changes:**
  - **`asChild` → `render`** on `Aperto.Trigger`, `Aperto.Overlay`, and `Aperto.Content` (used internally to compose Motion elements). If you compose these with the function form of `render`, spread every prop from the first argument (including `ref`).
  - **`forceMount` is replaced by `keepMounted`** on `Aperto.Portal`, following Base UI's Dialog API.
  - **`onOpenChange`** now receives Base UI's `(open, eventDetails)` signature. The extra `eventDetails` argument is additive; existing one-argument handlers keep working.
  - **Data attribute change.** Base UI emits `data-open` / `data-closed` instead of Radix's `data-state="open"`; the internal `data-radix-*` attributes are gone. Update any styling or selectors that relied on them.

  **Note for Motion:** Aperto's exit animations and shared-element morph are driven by Motion, whose animations are invisible to Base UI's `getAnimations()`-based unmount detection. Aperto handles this internally (`keepMounted` portal + a `hidden` override so the content stays visible while Motion plays the exit); no consumer action is required.

### Patch Changes

- eb6d04e: Shared-element integrity: honour the declared aspect ratio, and make the flight seamless.
  - The expanded media box no longer flex-shrinks inside a height-capped panel (which silently distorted the declared `width`/`height` ratio — a 1:1 item rendered visibly non-square). Its size budget now derives from the panel's own cap minus a caption allowance, on desktop and mobile, and the mobile branch uses the item's real ratio instead of a hardcoded 3:2. New tuning vars: `--aperto-panel-max-h`, `--aperto-caption-allowance`.
  - The transition clone flies from/to the media inside the trigger (an explicit `[data-aperto-media-source]`, else the first `img`/`video`), not the whole thumbnail card — captions and badges inside `Aperto.Thumbnail` no longer distort the morph's shape.
  - The clone renders `thumbnailSrc` with `variant: "thumbnail"`, so consumer `renderImage` implementations reproduce the exact cache-hot URL already on screen; the morph never pops to a blank frame while the full-size asset loads.
  - Origin media now hides during flight at any nesting depth inside the trigger (descendant selectors, was direct-child only).

## 0.2.2

### Patch Changes

- 5eaad6b: Focus, layering, timing, and packaging fixes for Aperto from the component
  review:
  - Focus Return now targets the Thumbnail that opened the Media Transition: the
    opener index is stored when a thumbnail opens the group, and close restores
    focus to that thumbnail (falling back to the active thumbnail if the opener
    unmounted) instead of whichever item was navigated to last.
  - The shared-element transition clone now layers above the shipped overlay
    (`z-[1000]`) and content (`z-[1001]`) via
    `var(--patternmode-aperto-clone-z, 1002)` instead of a hardcoded
    `z-index: 30`, so the open/close animation no longer plays dimmed beneath the
    backdrop. Hosts can override the layer with the custom property.
  - `defaultOpen` on the primitive root now actually opens the dialog: the
    uncontrolled internal state initializes from `defaultOpen` instead of always
    starting closed.
  - The transition-completion timer holds the latest `onComplete` in a ref, so
    parent re-renders during a transition no longer restart the countdown (which
    could wedge the dialog blank). The 450ms duration fallback is unchanged.
  - Content children hidden with `opacity: 0` during `[data-aperto-transition]`
    now also get `pointer-events: none`, so invisible controls are not clickable
    mid-transition.
  - Packaging: the `"use client"` directive now survives into the built entry
    module (it previously lived on inner modules only, which the bundler drops),
    so the package imports cleanly from React Server Components.

## 0.2.1

### Patch Changes

- b8e0048: Consume the shared `@howells/motion` tokens instead of locally duplicated spring
  and easing values, so motion feel stays consistent across the catalog. No public
  API or behavior change: aperto drops its hand-copied token file, status reuses
  `easings.snappy`/`easings.smooth`, and stacksheet sources `snappy`/`subtle` from
  the shared springs while keeping its intentional `stiff` damping fork.
- Updated dependencies [b8e0048]
  - @howells/motion@0.1.0

## 0.2.0

### Minor Changes

- Align public package documentation, lint configuration, and React 19 release metadata.

## 0.1.4

### Patch Changes

- Switch package linting and formatting to the `@howells/lint` Ox lane.

## 0.1.3

### Patch Changes

- Configure `@howells/lint` across the monorepo, adopt Biome presets, and reformat source with 2-space indentation.

## 0.1.2

### Patch Changes

- Preserve expanded media aspect ratios, restore focus to the opening thumbnail on close, and use custom media renderers for transition clones.

## 0.1.1

### Patch Changes

- 8b66680: Add the new swipeable deck/card-stack package and let Aperto primitive content opt out of centered positioning with `placement="none"`.
