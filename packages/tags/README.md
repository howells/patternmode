# @patternmode/tags

Tag and tag input primitives for React.

Tags ships a shadcn-compatible `Badge`, a removable `Tag` chip, and `TagSelector` — a
combobox-style Tag Selector for choosing, creating, and removing Tag Items from a known
or open set.

```bash
npm install @patternmode/tags
```

Peer dependencies: `react >= 19`, `react-dom >= 19`.

## Quick start

`TagSelector` is controlled: pass the available `options`, the selected `value`, and an
`onChange` that receives the complete next selection. Every option and selection is a
Tag Item — an object with a stable `id` and a display `label` — never a plain string.

```tsx
import { TagSelector } from "@patternmode/tags";

import "@patternmode/tags/styles.css";
import type { TagItem } from "@patternmode/tags";
import { useState } from "react";

const options: TagItem[] = [
  { id: "accessible", label: "Accessible" },
  { id: "keyboard", label: "Keyboard first" },
];

export function Example() {
  const [value, setValue] = useState<TagItem[]>([]);

  return (
    <TagSelector
      aria-label="Project tags"
      onChange={setValue}
      options={options}
      placeholder="Select tags"
      value={value}
    />
  );
}
```

The classic layout renders the standard trigger, selected-tag display, search input, and
option listbox for you. Selected tags scroll horizontally by default. Use
`<TagSelector wrap … />` to let the field grow as tags fill each row. With the
composable layout, pass `wrap` to `TagSelector.Trigger`.

## Creating tags

Pass `onCreateItem` to allow an open set. When the search draft matches no existing
option, a `Create "…"` option appears; committing it calls `onCreateItem` with the
normalized label and adds the returned Tag Item to the selection. `onCreateItem` may be
async. Pasting comma- or newline-separated text creates or selects each label in one go —
duplicate labels in a single paste are deduped before creation.

```tsx
<TagSelector
  aria-label="Project tags"
  onChange={setValue}
  onCreateItem={(label) => ({ id: crypto.randomUUID(), label })}
  options={options}
  value={value}
/>
```

Use `name` to render hidden form inputs for each selected Tag Item (serialized with
`serializeItem`, which defaults to the item id), `filterOption` to customize search
filtering, `searchValue`/`onSearchChange` for a controlled query, and
`renderTag`/`renderOption` to customize selected-tag and option rendering.

`onCreateItem` may throw or reject to decline a label. Each failure reaches
`onCreateItemError` as a `TagCreationError` with the `label` and the original error as
`cause`; labels that were created are still selected, and an Enter-committed draft stays
in the search so it can be retried. Without `onCreateItemError` the error is rethrown.

## Composable layout

When the classic layout doesn't fit, own the structure with Tag Selector Parts. State,
context, and accessibility wiring live on `TagSelector.Root`; children you pass to
`TagSelector.List` replace the generated options.

```tsx
<TagSelector.Root aria-label="Project tags" onChange={setValue} options={options} value={value}>
  <TagSelector.Trigger placeholder="Pick tags" />
  <TagSelector.Content>
    <TagSelector.Search />
    <TagSelector.List>
      {options.map((item) => (
        <TagSelector.Option item={item} key={item.id} />
      ))}
    </TagSelector.List>
  </TagSelector.Content>
</TagSelector.Root>
```

`TagSelector.Empty` renders an empty message; leave `TagSelector.List` childless to fall
back to the generated, filtered option list.

## Inside a modal dialog

Pass a ref to the dialog content as `portalContainer` on `TagSelector` or
`TagSelector.Content`. This keeps search and scrolling inside the dialog's focus
and scroll boundaries. Without a container the popup mounts under the document body.

Radix Dialog handles Escape during capture. Let the picker close first by
preventing the dialog's dismissal while focus is in the picker.

```tsx
<Dialog.Content
  ref={dialogRef}
  onEscapeKeyDown={(event) => {
    if (
      event.target instanceof Element &&
      event.target.closest('[data-slot="tag-selector-content"]')
    ) {
      event.preventDefault();
    }
  }}
>
  <TagSelector
    onChange={setValue}
    options={options}
    portalContainer={dialogRef}
    value={value}
    wrap
  />
</Dialog.Content>
```

## Keyboard behavior

- `Enter` / `Space` on the trigger opens the popover and focuses the search.
- `ArrowDown` / `ArrowUp` skip disabled options. The active option scrolls into
  view and is announced via `aria-activedescendant`.
- Choosing an option toggles its selection, clears the filter and keeps focus in search.
- `Enter` selects the active option, or commits the current draft when no option is
  active. `,` also commits drafts; `separators` replaces `,` with your own keys, and Enter
  always commits. Commits are ignored while an IME composition is in progress.
- `Backspace` in an empty search removes the last selected tag.

## Styling

Import the stylesheet once:

```tsx
import "@patternmode/tags/styles.css";
```

The rules live in `@layer components`, so your own utilities override them.
The published `styles.css` is compiled and needs no Tailwind; the shadcn
registry item ships the source stylesheet, which needs Tailwind CSS v4.

Every part carries a `patternmode-tag*` class and a `data-slot` attribute
(`tag`, `badge`, `tag-selector`, `tag-selector-trigger`, `tag-selector-content`,
`tag-selector-search`, `tag-selector-list`, `tag-selector-option`, `tag-selector-empty`)
for targeted overrides.
