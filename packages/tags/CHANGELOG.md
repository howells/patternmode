# @patternmode/tags

## 3.2.0

### Minor Changes

- 8ec6df6: Pass `wrap` to TagSelector or TagSelector.Trigger to show selected tags on multiple rows. Use `portalContainer` on TagSelector or TagSelector.Content to keep the popup inside a modal dialog. The selector has larger remove targets, keeps focus in search after selection and skips disabled options during keyboard navigation.

## 3.1.1

### Patch Changes

- 0c7497d: Keep the tag menu on screen when creating a long label. Give labels enough line height to show the bottoms of letters when text is clipped to fit. Include the visible selection or placeholder in the tag selector’s accessible name.

## 3.1.0

### Minor Changes

- ce95561: TagSelector keyboard and semantics fixes.

  - `renderTag`'s `removeProps` now describe a non-interactive remove mark (`aria-hidden`, `title`, `onClick`) for a `<span>`, because the trigger is already a button and buttons cannot nest. Spreading them onto an element still type-checks.
  - The trigger uses Base UI's `disabled` handling, and the search field focuses when the popup opens.
  - Arrow keys and Enter track the highlighted option by id. A highlight whose option disappears is cleared.
  - Pasted text splits on the configured `separators`.

### Patch Changes

- Updated dependencies [ce95561]
- Updated dependencies [ce95561]
  - @patternmode/scrollframe@2.0.11
  - @patternmode/system@1.1.0

## 3.0.0

### Major Changes

- d960b32: Creation failures reach the consumer, and Tag takes only `variant`.

  - **Fix:** a throwing or rejecting `onCreateItem` used to become an unhandled rejection from Enter, paste or the create option, and one failure in a paste discarded every label. Each failed label now produces a `TagCreationError` (exported, with `label` and the original error as `cause`) passed to the new `onCreateItemError` prop. Labels that were created are still selected, and an Enter-committed draft stays in the search for a retry. Without `onCreateItemError` the error is rethrown, as before.
  - **Breaking:** removed the deprecated `tone` prop on `Tag` and the `TagTone` type. Use `variant`; a Tag without one is still `"secondary"`.
  - **Breaking:** `TagSelector.Option` takes a required `item`. Its undocumented `option` prop is removed, and rendering it with neither is no longer possible.
  - `separators` now defaults to `[","]` and lists only the keys that commit in addition to Enter, which always commits. Behaviour is unchanged: Enter already committed whatever `separators` held.

### Patch Changes

- d960b32: Motion fixes.

  - Swatch: a Distribution Bar boundary moved by key lands at once; the settle transition no longer lags a held arrow key.
  - Channel: the active thumb's core scales on a plain ease-out, without overshoot or delay.
  - Deck: a leaving card fades on a linear curve, not ease-in.
  - Tags and Aperto: hover styles apply only on devices that hover with a fine pointer, so a tap no longer leaves them stuck.

- d960b32: Author each stylesheet with Tailwind v4 `@apply` against the theme, like the other packages. Class names, `data-*` selectors and `--patternmode-*` properties are unchanged, and the compiled `styles.css` resolves to the same declarations, with these exceptions:

  - Swatch and ScrollFrame now declare `@layer theme, base, components, utilities;` before their rules. If their stylesheet loaded before the app declared its own layer order, `components` was registered ahead of `theme` and `base`, so the app's base reset outranked these rules. `components` now always sorts after them. Tags and Channel already declared it.
  - Tags (the trigger's focus halo and the search field's focus border) and ScrollFrame (the scrollbar thumb, and the control's background and border) use `color-mix()`. The compiled sheet now carries a fallback for browsers without `color-mix()`: the halo and border draw in the solid ring colour, the thumb in solid `currentColor`, and the control in the solid card and border colours, where those browsers previously dropped the declaration. Browsers with `color-mix()` are unaffected.
  - Spacing and font weight read the host's Tailwind theme (`--spacing`, `--font-weight-medium`), and Swatch's icon colour reads `--color-white`, falling back to the previous values when the theme does not define them.
  - Transitions are written as `transition-property`, `transition-duration` and `transition-timing-function` instead of the `transition` shorthand, so they no longer reset `transition-delay`. Nothing in these stylesheets sets a delay, so the delay is still 0s unless an app sets one.

  The shadcn registry items for Swatch, Tags and ScrollFrame now ship `styles.css` as a file, like Channel, which needs Tailwind CSS v4 to compile.

- Updated dependencies [d960b32]
- Updated dependencies [d960b32]
- Updated dependencies [d960b32]
  - @patternmode/scrollframe@2.0.10
  - @patternmode/system@1.0.0

## 2.0.9

### Patch Changes

- e8d30a9: The Tag Selector's active option is now easy to see. It used the same `--muted` fill as hover, about 1.1:1 against the popover, and it's the only focus indicator keyboard users get in the list. It now uses the theme's `--accent` fill and `--accent-foreground` text, with an inset hairline in `--ring` that measures 7.6:1 against the popover. Hover keeps the quieter `--muted` fill.
- Updated dependencies [e8d30a9]
  - @patternmode/system@0.8.1
  - @patternmode/scrollframe@2.0.9

## 2.0.8

### Patch Changes

- e1ab95a: Make the Tag Selector easier to find and use:

  - Keyboard focus on the trigger is now a full-strength ring-coloured border with a soft halo. Before, it was a faint border shift that measured 2.3:1 against the resting border, and a halo of 1.2:1.
  - The halo now follows the theme's `--ring` instead of a fixed pine.
  - On touch screens the search field uses 16px text, so iOS no longer zooms the page when the selector opens.
  - A `link` tag now shows its underline. The label clipped it before.
  - Without a theme, the placeholder fallback colour is now the same readable grey the other muted text uses.
  - The stylesheet declares the full cascade-layer order before opening `components`, so a host's base reset can't outrank it.
  - Each selected tag in the trigger now has a remove mark. A click or tap removes that tag without opening the menu. Because the trigger is itself a button, the mark is not a second button: keyboard and screen reader users remove tags by toggling the option in the list, or with Backspace in an empty search, as before. On touch screens the mark is the full height of the tag.
  - The trigger now shows a dropdown arrow, which turns over while the menu is open.
  - A `selected` tag now shows the ring colour on its own 1px border. Before, a second, near-black ring was drawn inside the border, so a selected tag looked heavier than every other tag. Filled tags (`default`, `destructive`) show an outer ring instead, separated by a gap.

- Updated dependencies [e1ab95a]
  - @patternmode/scrollframe@2.0.8

## 2.0.7

### Patch Changes

- Updated dependencies
  - @patternmode/system@0.8.0
  - @patternmode/scrollframe@2.0.7

## 2.0.6

### Patch Changes

- f45a3e1: Update @base-ui/react to the latest release.
- Updated dependencies [f45a3e1]
  - @patternmode/scrollframe@2.0.6

## 2.0.5

### Patch Changes

- Rebuild the component packages with current native TypeScript 7, tsdown, and CSS tooling. Public exports and component behavior are preserved.
- Updated dependencies
  - @patternmode/scrollframe@2.0.5
  - @patternmode/system@0.7.2

## 2.0.4

### Patch Changes

- Updated dependencies
  - @patternmode/system@0.7.1
  - @patternmode/scrollframe@2.0.4

## 2.0.3

### Patch Changes

- d419a31: `data-testid` no longer ships in the rendered DOM; `data-slot` is the hook.

  Five packages emitted test hooks into every consumer's production markup. In halo, scrollframe and tags the attribute sat directly beside a `data-slot` carrying the same value, so it was pure duplication. In briolette and status there was no slot at all, so those elements now gain the `data-slot` they should always have had: `briolette-sphere`, `status-mark-fill`, `status-mark-border`, `status-mark-fill-sweep`, `status-mark-null`.

  ScrollFrame's fade parts lose `data-testid="scrollframe-fade-<axis>-<edge>"`, which only ever restated the `data-axis` and `data-edge` attributes they already carry — query those instead.

  **If you select any of these in your own tests, switch to `data-slot`.** It is the documented convention across this catalog and the one to rely on. `@patternmode/tags` is the single case with no direct replacement: the selected-tag scroll region passed its hook through to `ScrollFrame`, which sets its own `data-slot` after spreading consumer props, so the value never survived to the DOM. Target `.patternmode-tag-selector__scroll`, which is part of the published styling contract.

- Updated dependencies
- Updated dependencies [d419a31]
  - @patternmode/system@0.7.0
  - @patternmode/scrollframe@2.0.3

## 2.0.2

### Patch Changes

- Updated dependencies [fb9ef78]
  - @patternmode/scrollframe@2.0.2

## 2.0.1

### Patch Changes

- Updated dependencies [c55e9be]
  - @patternmode/system@0.6.0
  - @patternmode/scrollframe@2.0.1

## 2.0.0

### Major Changes

- ae67cf0: Re-release the theme variable rename as a major.

  The move to shadcn's theme variable vocabulary was previously staged as a minor. It is a breaking change: its own notes tell consumers who set the old custom properties that they must migrate, and a consumer who themed Tags through the old names gets the package's built-in fallbacks instead once it lands.

  Shipping that on a minor meant any consumer on a `^1.0.0` caret absorbed it silently on their next install, for reasons unrelated to this package. That is the failure it is most important to avoid, so it ships as a major and consumers upgrade deliberately.

  Two of the renames are worth reading carefully, because the old name survives with a different meaning rather than failing loudly:
  - **`--muted`** previously meant muted _foreground_ (text). It now means a muted _surface_.
  - **`--accent`** previously meant the accent colour. Tags no longer reads it at all — set `--ring` instead.

  Old values are preserved as `var()` fallbacks, so nothing renders differently out of the box. Consumers already using shadcn's variables pick Tags up with no configuration.

### Patch Changes

- ae67cf0: Read the standard `--border` theme variable instead of `--border-subtle`.

  `--border-subtle` was the one custom property in Patternmode's CSS vocabulary that is not part of the shadcn theme token set, so a consumer wiring up a stock shadcn theme got every other Tags colour themed and this one silently falling back to a hardcoded hex. It now reads `--border`, which shadcn defines.

  Fallback values are unchanged, so nothing renders differently out of the box. **Consumers who set `--border-subtle` to theme Tags must set `--border` instead** — and if they already define `--border` for shadcn, Tags now picks it up with no configuration.

- Updated dependencies [ae67cf0]
  - @patternmode/scrollframe@2.0.0

## 1.1.1

### Patch Changes

- Updated dependencies [f7463da]
- Updated dependencies [f7463da]
- Updated dependencies [f7463da]
  - @patternmode/scrollframe@1.1.1
  - @patternmode/system@0.5.0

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
- Updated dependencies [eda5188]
  - @patternmode/system@0.4.1
  - @patternmode/scrollframe@1.1.0

## 1.0.0

### Major Changes

- 5985325: Migrate from Radix UI to Base UI (`@base-ui/react`). Radix is in maintenance; Base UI is its successor.

  **Breaking changes:**
  - **`asChild` → `render`** on `Badge`. Use Base UI's `render` prop; if you use its function form, spread every prop from the first argument (including `ref`).
  - **New popover DOM.** The popover content is now built from Base UI's `Popover.Positioner` wrapping `Popover.Popup` (an extra positioning element between the portal and the content). Descendant selectors targeting the content still work via `[data-slot="tag-selector-content"]`, but structural (direct-child) selectors may need updating.
  - **CSS variable renames.** If you override the popover stylesheet, `--radix-popover-content-available-height` is now `--available-height` and `--radix-popover-trigger-width` is now `--anchor-width` (both exposed on the Positioner).
  - The popover popup no longer carries `role="dialog"` — it is a plain container hosting the combobox/listbox pattern (unchanged behaviour, cleaner semantics for screen readers).

### Patch Changes

- Updated dependencies [5985325]
  - @patternmode/scrollframe@1.0.0

## 0.2.3

### Patch Changes

- ad2c305: Accessibility, composability, and input-handling fixes for TagSelector from the
  component review:
  - The option list now renders as a real `role="listbox"`, and the search input
    declares `role="combobox"` with `aria-expanded`, so the semantics the trigger
    and search already announced (`aria-haspopup`, `aria-controls`,
    `aria-activedescendant`) point at elements that exist.
  - Consumer-provided `TagSelector.List` children now win over the generated
    options, making the exported `TagSelector.Option` part composable; the list
    only falls back to generated options when no children are passed. Standalone
    `TagSelector.Option` ids now use the root's `{listboxId}-option-{id}` scheme
    so active-option highlighting and `aria-activedescendant` work in composable
    layouts.
  - Async `onCreateItem` resolution now merges created items into the latest
    selection instead of a pre-await snapshot, so selections made while creation
    is in flight survive.
  - Pasted duplicate labels are deduped by normalized label before resolving, so
    one paste can no longer create duplicate items.
  - Enter and separator keydowns are ignored while an IME composition is in
    progress, so composition commits no longer create tags.
  - Keyboard navigation now scrolls the active option into view.
  - Packaging: the `"use client"` directive now survives into `dist/index.mjs`
    (it previously lived on inner modules only, which tsdown drops), so the
    package imports cleanly from React Server Components.

- Updated dependencies [f35ca73]
- Updated dependencies [b2ae98e]
- Updated dependencies [094bdf0]
  - @patternmode/system@0.4.0
  - @patternmode/scrollframe@0.3.0

## 0.2.2

### Patch Changes

- Updated dependencies [2aa9530]
- Updated dependencies [8141b17]
  - @patternmode/system@0.3.0
  - @patternmode/scrollframe@0.2.3

## 0.2.1

### Patch Changes

- Updated dependencies
  - @patternmode/scrollframe@0.2.1

## 0.2.0

### Minor Changes

- Align public package documentation, lint configuration, and React 19 release metadata.

### Patch Changes

- Updated dependencies
  - @patternmode/scrollframe@0.2.0
  - @patternmode/system@0.2.3

## 0.1.2

### Patch Changes

- Switch package linting and formatting to the `@howells/lint` Ox lane.
- Updated dependencies
  - @patternmode/scrollframe@0.1.4
  - @patternmode/system@0.2.2

## 0.1.1

### Patch Changes

- Configure `@howells/lint` across the monorepo, adopt Biome presets, and reformat source with 2-space indentation.
- Updated dependencies
  - @patternmode/scrollframe@0.1.3
  - @patternmode/system@0.2.1
