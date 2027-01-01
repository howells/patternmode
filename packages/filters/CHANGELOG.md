# @patternmode/filters

## 0.1.3

### Patch Changes

- 4afb781: Wait for the input method to finish composing text before applying a filter rule. Pressing Enter to choose a character no longer applies the unfinished text.

## 0.1.2

### Patch Changes

- 53f1d90: Keep newer text in SearchField when earlier searches return late. Wait for text composition to finish before searching and leave slash shortcuts inside dialogs, menus and listboxes alone.
- 0c7497d: Allow taps on filter options in WebKit. Commit the last typed value before a click outside dismisses a filter. Keep the remove button and focus ring visible in narrow toolbars, size popovers to the screen and inherit the page typeface in inputs.

## 0.1.1

### Patch Changes

- 15a6d64: Require zod 4.6.6 or later, which fixes memory exhaustion when validating oversized constrained collections.
