import type { Metadata } from "next";
import type { ReactNode } from "react";

/** A named row beside what it does, in a component's reference. */
export interface ReferenceRow {
  description: ReactNode;
  name: string;
}

export interface CatalogueEntry {
  /** What the package handles for you, from keyboard to reduced motion. */
  access: {
    intro: string;
    rows: ReferenceRow[];
    title: "Accessibility" | "Keyboard and accessibility";
  };
  /** The page's meta description. */
  description: string;
  /** The paragraph under the component name on its own page. */
  lead: string;
  name: string;
  /** npm package name; also the key for the version read from its manifest. */
  packageName: string;
  /** Three neighbours, by slug. */
  related: [string, string, string];
  /** One line for a Related card on another component's page. */
  relatedLine: string;
  slug: string;
  /** The caption under the component's tile in the Home catalogue. */
  summary: string;
}

const HANDLES = "What it handles without extra wiring.";

/**
 * Every component package. The bento's order and tile sizes live in
 * lib/bento.ts.
 */
export const catalogue: CatalogueEntry[] = [
  {
    access: {
      intro: HANDLES,
      rows: [
        {
          description: "Pops the top sheet. Turn off with closeOnEscape: false.",
          name: "Escape",
        },
        {
          description:
            "Each sheet is a dialog. Focus moves in on open and returns to the opener on close.",
          name: "Focus",
        },
        {
          description: 'Names the dialog. Defaults to "Sheet dialog"; set it per sheet.',
          name: "ariaLabel",
        },
        {
          description: "Sheets crossfade instead of sliding: 200ms in, 150ms out.",
          name: "Reduced motion",
        },
      ],
      title: "Keyboard and accessibility",
    },
    description: "Typed Sheet Stacks with push, navigate, replace, and composable Sheet Parts.",
    lead: "Sheets you open, push and pop from anywhere in a React app. Side sheets on desktop, bottom sheets on phones, from one API.",
    name: "Stacksheet",
    packageName: "@patternmode/stacksheet",
    related: ["aperto", "scrollframe", "verge"],
    relatedLine: "Sheets you open, push and pop.",
    slug: "stacksheet",
    summary:
      "Sheets that push, pop and replace from anywhere in the app. Side sheets on desktop, bottom sheets with snap points on phones, from one API.",
  },
  {
    access: {
      intro: HANDLES,
      rows: [
        {
          description: "Move the focused boundary by one step. Each handle is a slider.",
          name: "Arrow keys",
        },
        { description: "Move ten steps.", name: "Page Up, Page Down" },
        {
          description: "Move the boundary as far as minValue allows. No segment drops below it.",
          name: "Home, End",
        },
        {
          description: "The bar is a fieldset; its legend names each segment and value.",
          name: "Legend",
        },
      ],
      title: "Keyboard and accessibility",
    },
    description:
      "Color, gradient, image, and weighted palette swatches with selection, remove, unavailable, and contrast-aware states.",
    lead: "Colour, gradient, image and palette swatches. A distribution bar edits how a palette divides; a display shows it read-only.",
    name: "Swatch",
    packageName: "@patternmode/swatch",
    related: ["parquet", "channel", "halo"],
    relatedLine: "Colour and palette swatches.",
    slug: "swatch",
    summary:
      "Colours, gradients, images and weighted palettes on one size scale, with selected, transparent and unavailable states.",
  },
  {
    access: {
      intro: HANDLES,
      rows: [
        {
          description: "Names the scroll area. Every example in the README passes one.",
          name: "aria-label",
        },
        {
          description: "Real buttons that take the focus ring from --ring and scroll one step.",
          name: "Previous, Next",
        },
        {
          description: "Fades stop animating and the controls scroll instantly.",
          name: "Reduced motion",
        },
        {
          description: "Stay mounted, so wheel and touch scrolling still work.",
          name: "Hidden scrollbars",
        },
      ],
      title: "Keyboard and accessibility",
    },
    description: "Base UI-backed scroll frames with eased edge fades and movement controls.",
    lead: "A scroll area whose edge fades show only while there is more to see, with quiet scrollbars and optional previous and next buttons.",
    name: "ScrollFrame",
    packageName: "@patternmode/scrollframe",
    related: ["deck", "stacksheet", "thumbnail"],
    relatedLine: "Scroll areas with fades and quiet scrollbars.",
    slug: "scrollframe",
    summary:
      "Edge fades that show only while there’s more to scroll, with optional next and previous controls.",
  },
  {
    access: {
      intro:
        "Finished areas are announced. Moving and resizing leave the original photo unchanged.",
      rows: [
        {
          description: "Starts an area or chooses the point at its centre.",
          name: "Enter",
        },
        {
          description: "Move the area 1%. Hold Shift for 10%.",
          name: "Arrow keys",
        },
        {
          description: "Steps through the four edges. Each is a slider.",
          name: "Tab",
        },
        {
          description: "Cancels the edit and restores the last area.",
          name: "Escape",
        },
        { description: "Clears the area.", name: "Delete" },
      ],
      title: "Keyboard and accessibility",
    },
    description:
      "A photo area and point selector with touch, mouse and keyboard controls. Positions refer to the original image.",
    lead: "Select an area or a point on a photo. You get its coordinates in the original image.",
    name: "ImageRegion",
    packageName: "@patternmode/thumbnail",
    related: ["thumbnail", "aperto", "swatch"],
    relatedLine: "Choose an area or a point on a photo.",
    slug: "imageregion",
    summary:
      "Drag out an area or tap a point on any photo. Adjust it by hand or keyboard. A cancelled drag puts back what was there.",
  },
  {
    access: {
      intro: "Decide the alt text from the row around the image.",
      rows: [
        {
          description: "The default. If the row already names the thing, repeating it is noise.",
          name: 'alt=""',
        },
        {
          description:
            "Your own element keeps its own alt and props. The frame doesn't wrap or clone them.",
          name: "children",
        },
        {
          description: "Follows prefers-color-scheme. A black edge on a dark surface would vanish.",
          name: "Dark mode",
        },
      ],
      title: "Accessibility",
    },
    description: "Framed images with an inset hairline, optional lift, and flexible sizing.",
    lead: "A framed image. The edge is drawn inside the picture, so it reads as a window onto the image rather than a field holding one.",
    name: "Thumbnail",
    packageName: "@patternmode/thumbnail",
    related: ["aperto", "imageregion", "swatch"],
    relatedLine: "A framed image with an inset edge.",
    slug: "thumbnail",
    summary: "An inset hairline, so an image reads as a window rather than a form field.",
  },
  {
    access: {
      intro: "Keyboard and touch work without extra wiring. Touch hit areas are yours to size.",
      rows: [
        {
          description:
            "Tabbing into the row reveals the slot. Controls stay in the tab order at rest.",
          name: "Tab",
        },
        {
          description:
            "Nothing hides, and controls get a wider gap. Give each one a 48×48px hit area.",
          name: "Touch",
        },
        {
          description: "Renders the real element, so a row in a list can be an li and a cell a td.",
          name: "as",
        },
        { description: "The fade is dropped.", name: "Reduced motion" },
      ],
      title: "Keyboard and accessibility",
    },
    description: "A reserved slot whose controls reveal on hover, on focus, and always on touch.",
    lead: "Row actions that rest hidden and appear on hover, on focus, and always on touch. They hold their space throughout, so nothing moves.",
    name: "Verge",
    packageName: "@patternmode/verge",
    related: ["tags", "thumbnail", "stacksheet"],
    relatedLine: "Row actions that appear on hover or focus.",
    slug: "verge",
    summary:
      "Row controls that appear on hover and focus, and always on touch, without moving anything.",
  },
  {
    access: {
      intro:
        "A mark with a label is an image with a name. Without one it is hidden from assistive technology.",
      rows: [
        {
          description:
            'Gives the mark role="img" and that name. Without it the mark is aria-hidden.',
          name: "label",
        },
        {
          description: "Use for progress nobody has measured yet. Zero means measured and empty.",
          name: "Null",
        },
        {
          description: "Changes snap instead of animating. Set motion={false} to always snap.",
          name: "Reduced motion",
        },
      ],
      title: "Accessibility",
    },
    description: "Animated discrete progress marks with fill and border variants.",
    lead: "A small progress mark in quarter steps. Not measured yet looks different from nothing done.",
    name: "Status",
    packageName: "@patternmode/status",
    related: ["swatch", "channel", "tags"],
    relatedLine: "A small progress mark in quarter steps.",
    slug: "status",
    summary:
      "Progress in quarter steps, with its own mark for not yet known, which is different from zero.",
  },
  {
    access: {
      intro:
        "The deck is one tab stop, announced as a slider. Both arrow keys bring up the next card. The key only picks the side the current card leaves by.",
      rows: [
        {
          description: "Sends the current card off to the right, if right is an allowed direction.",
          name: "ArrowRight",
        },
        {
          description: "Sends the current card off to the left, if left is an allowed direction.",
          name: "ArrowLeft",
        },
        {
          description:
            "Names the deck, or a card when set on Deck.Card. The current card is announced as the slider's value.",
          name: "aria-label",
        },
        {
          description: "Cards change in place, without sliding or fading.",
          name: "Reduced motion",
        },
      ],
      title: "Keyboard and accessibility",
    },
    description:
      "Card decks with cyclic stacks, finite advance flows, velocity gestures, and keyboard control.",
    lead: "A stack of cards you drag, fling or arrow through. It can cycle forever or run out, and late cards rise in from beneath.",
    name: "Deck",
    packageName: "@patternmode/deck",
    related: ["aperto", "scrollframe", "thumbnail"],
    relatedLine: "A stack of cards you swipe through.",
    slug: "deck",
    summary:
      "A stack of cards you swipe or key through, on a loop or until it runs out. Late cards rise in from below.",
  },
  {
    access: {
      intro: "The mosaic is a picture. Put the same values in text beside it.",
      rows: [
        {
          description:
            "The mosaic carries no name of its own, and hover labels can't be reached by keyboard. List the values nearby.",
          name: "Text alternative",
        },
        {
          description:
            "Built-in labels pick light or dark text from each tile's perceptual lightness.",
          name: "Label contrast",
        },
        {
          description: "The morph is switched off. disableMotion does the same everywhere.",
          name: "Reduced motion",
        },
      ],
      title: "Accessibility",
    },
    description:
      "A proportional color mosaic that re-tiles and morphs as a palette's weights change.",
    lead: "A colour mosaic where each tile's area is its weight. When the palette changes, the tiles re-pack and morph into place.",
    name: "Parquet",
    packageName: "@patternmode/parquet",
    related: ["swatch", "status", "briolette"],
    relatedLine: "Shows palette weight as tile area.",
    slug: "parquet",
    summary:
      "A colour mosaic where each tile’s area is its share, re-tiling as the palette changes.",
  },
  {
    access: {
      intro: "Both controls take arrow keys.",
      rows: [
        { description: "On the pad, nudge saturation.", name: "Left, Right" },
        { description: "On the pad, nudge lightness.", name: "Up, Down" },
        { description: "Takes larger steps.", name: "Shift" },
        {
          description: "The arc is a hidden slider, so arrow keys set hue from 0 to 359.",
          name: "Hue",
        },
        {
          description:
            'A hidden fieldset legend, used when there is no aria-label. Defaults to "Color".',
          name: "label",
        },
      ],
      title: "Keyboard and accessibility",
    },
    description: "Round saturation and lightness color picker with a compact hue smile arc.",
    lead: "A round colour picker. The pad sets saturation and lightness; a short arc beside it sets hue.",
    name: "Halo",
    packageName: "@patternmode/halo",
    related: ["briolette", "channel", "swatch"],
    relatedLine: "A round picker for saturation and lightness.",
    slug: "halo",
    summary:
      "A round saturation and lightness pad with a small hue arc. Drag it or use the arrow keys.",
  },
  {
    access: {
      intro: "Built on Base UI, which handles focus, keys, pointer input and forms.",
      rows: [
        {
          description:
            'Names the slider. In a range the thumbs become "start" and "end"; thumbLabels renames them.',
          name: "label",
        },
        {
          description: 'Announces values in your own words, such as "warmer" rather than a number.',
          name: "getValueText",
        },
        {
          description: "How far the arrow keys and the larger keyboard steps move a thumb.",
          name: "step, largeStep",
        },
        {
          description: "The press animation follows the reduced motion setting.",
          name: "Reduced motion",
        },
      ],
      title: "Keyboard and accessibility",
    },
    description: "Gradient channel sliders with glass thumbs and Swatch sizing.",
    lead: "A gradient slider for one colour channel, with glass thumbs. One value or a range. Your app supplies the gradient and the colour maths.",
    name: "Channel",
    packageName: "@patternmode/channel",
    related: ["halo", "swatch", "briolette"],
    relatedLine: "A gradient slider for one colour channel.",
    slug: "channel",
    summary: "Gradient sliders with glass thumbs, for one value or a range, sized to match Swatch.",
  },
  {
    access: {
      intro: "Open, move between items and close without a pointer.",
      rows: [
        {
          description:
            "Open the focused thumbnail. Each one is a button named “Open” and the item’s title.",
          name: "Enter, Space",
        },
        {
          description: "Move to the previous or next item while open.",
          name: "ArrowLeft, ArrowRight",
        },
        {
          description: "Closes, and focus returns to the thumbnail that opened it.",
          name: "Escape",
        },
      ],
      title: "Keyboard and accessibility",
    },
    description:
      "Thumbnail-to-expanded media transitions with image, video, and keyboard navigation.",
    lead: "Thumbnails that open into a full image or video in place, and close back into the thumbnail they came from.",
    name: "Aperto",
    packageName: "@patternmode/aperto",
    related: ["thumbnail", "deck", "stacksheet"],
    relatedLine: "Opens a thumbnail into a full image.",
    slug: "aperto",
    summary:
      "A thumbnail that opens into the full image or video and closes back into place. Drag down to dismiss.",
  },
  {
    access: {
      intro: "Everything you can do by dragging, you can do with keys.",
      rows: [
        { description: "Spin the sphere.", name: "Arrow keys" },
        { description: "Selects the facet facing you.", name: "Enter" },
        { description: "Clears the value.", name: "Escape" },
        {
          description: 'Names the sphere. Defaults to "Color".',
          name: "label",
        },
        {
          description: "No idle drift, inertia or morphs. Only direct moves remain.",
          name: "Reduced motion",
        },
      ],
      title: "Keyboard and accessibility",
    },
    description:
      "Spinnable geodesic color sphere whose facets refine around each selection in OKLab.",
    lead: "A spinnable sphere of colour facets. Pick one and the sphere repaints with close neighbours of it, so each choice narrows the next.",
    name: "Briolette",
    packageName: "@patternmode/briolette",
    related: ["halo", "channel", "parquet"],
    relatedLine: "A spinnable colour sphere.",
    slug: "briolette",
    summary:
      "A spinnable colour sphere of 80 facets. Pick one and the rest repaint as its near neighbours.",
  },
  {
    access: {
      intro: "A combobox you can run from the keyboard alone.",
      rows: [
        {
          description: "On the trigger, open the list and move focus to search.",
          name: "Enter, Space",
        },
        {
          description:
            "Move through options. Focus stays in search; aria-activedescendant follows.",
          name: "ArrowUp, ArrowDown",
        },
        {
          description: "Selects the active option, or creates the typed tag.",
          name: "Enter",
        },
        { description: "Commits what you've typed as a tag.", name: "Comma" },
        {
          description: "In an empty search, removes the last tag.",
          name: "Backspace",
        },
      ],
      title: "Keyboard and accessibility",
    },
    description:
      "Badge-based tag pills and controlled command selectors for filtering, categorizing, and lightweight metadata workflows.",
    lead: "Badges, removable tag chips, and a selector for choosing, creating and removing tags from a list.",
    name: "Tags",
    packageName: "@patternmode/tags",
    related: ["verge", "swatch", "status"],
    relatedLine: "Chips and a selector for choosing tags.",
    slug: "tags",
    summary:
      "Tag chips and a tag picker with search, create and paste. Commas or new lines add several at once, without duplicates.",
  },
  {
    access: {
      intro: "The / and F shortcuts pause while you type or use a menu, listbox or another dialog.",
      rows: [
        { description: "Moves focus to search.", name: "/" },
        {
          description: "Opens AddFilter to pick a field and start a rule.",
          name: "F",
        },
        {
          description: "Move through fields or options inside any filter popover.",
          name: "ArrowUp, ArrowDown",
        },
        {
          description:
            "Searches now, without waiting for the pause, or selects the highlighted option.",
          name: "Enter",
        },
        { description: "Leaves search or closes the picker.", name: "Escape" },
      ],
      title: "Keyboard and accessibility",
    },
    description:
      "Composable filter toolbar, debounced search field, sentence filter chips, option pickers, and typed rule editors.",
    lead: "The filtering bar behind DataGrid, built as its own parts: SearchField, AddFilter, FilterChip, FilterOptions, RuleEditor and ToolbarPages.",
    name: "Filters",
    packageName: "@patternmode/filters",
    related: ["datagrid", "tags", "scrollframe"],
    relatedLine: "Sentence filter chips, rule editors and list toolbars.",
    slug: "filters",
    summary:
      "Search, sentence filter chips, typed rule editors and toolbar paging for any filtered list or grid.",
  },
  {
    access: {
      intro: "A real HTML table with keyboard-accessible menus, popovers and shortcuts.",
      rows: [
        {
          description: "Jumps to search or opens the Filter picker.",
          name: "/, F",
        },
        {
          description: "The primary sorted column header exposes aria-sort automatically.",
          name: "aria-sort",
        },
        {
          description: "Column menus, sort priority, column toggles and cell popovers are Base UI.",
          name: "Menus & popovers",
        },
        {
          description:
            "Section rows fold with aria-expanded; rows-per-page and paging stay keyboard reachable.",
          name: "Tree & paging",
        },
      ],
      title: "Keyboard and accessibility",
    },
    description:
      "Kitchen-sink React data grid on TanStack Table and Patternmode Filters: search, typed filter rules, multi-sort, column pinning, reorder, foldable sections, paging, and URL state.",
    lead: "The kitchen-sink table for data held in the page: search, typed filter rules, multi-sort, pinned and reorderable columns, foldable sections, footers, paging and URL sync.",
    name: "DataGrid",
    packageName: "@patternmode/datagrid",
    related: ["filters", "scrollframe", "stacksheet"],
    relatedLine: "Kitchen-sink table with filters, multi-sort and pinning.",
    slug: "datagrid",
    summary:
      "A kitchen-sink data grid on TanStack Table and Filters: typed rules, multi-sort, column menus, pinning, footers, sections and URL state.",
  },
];

export const findEntry = (slug: string): CatalogueEntry => {
  const entry = catalogue.find((item) => item.slug === slug);

  if (entry === undefined) {
    throw new Error(`No catalogue entry for "${slug}"`);
  }

  return entry;
};

/** A component page's title and meta description. */
export const componentMetadata = (slug: string): Metadata => {
  const entry = findEntry(slug);

  return {
    description: entry.description,
    title: `${entry.name} | Patternmode`,
  };
};

export const isComponentSlug = (slug: string): boolean =>
  catalogue.some((item) => item.slug === slug);
