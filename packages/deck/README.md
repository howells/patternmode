# @patternmode/deck

Composable Deck primitives for React.

```tsx
"use client";

import { Deck } from "@patternmode/deck";

import "@patternmode/deck/styles.css";

const projects = ["Oak console", "Walnut chair", "Linen pendant"];
const card = {
  background: "var(--card, white)",
  border: "1px solid var(--border, #ddd)",
};

export function Example() {
  return (
    <Deck aria-label="Projects" mode="finite" style={{ height: 320, width: 240 }}>
      {projects.map((name) => (
        <Deck.Card aria-label={name} key={name} style={card}>
          {name}
        </Deck.Card>
      ))}
      <Deck.Empty>No cards left</Deck.Empty>
    </Deck>
  );
}
```

The rules live in `@layer components`, so your own utilities override them.
The published `styles.css` is compiled and needs no Tailwind; the shadcn
registry item ships the source stylesheet, which needs Tailwind CSS v4.

Use `mode="cycle"` for a repeating Deck, or `mode="finite"` when advanced Cards should exhaust into `Deck.Empty`.

## Keyboard

The Deck is one tab stop. When it has focus, the active card shows a `--ring`
outline.

| Key         | Action                                                             |
| ----------- | ------------------------------------------------------------------ |
| Left arrow  | Sends the active card off to the left and brings up the next one.  |
| Right arrow | Sends the active card off to the right and brings up the next one. |

Both arrows move forward through the deck. The arrow only chooses which side
the card leaves by. With reduced motion, cards change in place, without sliding or fading.
A direction left out of `allowedDirections` ignores its
arrow, and `disabled` ignores both. In `mode="finite"` the last advance shows
`Deck.Empty`.

Screen readers hear the Deck as a slider named by its `aria-label`, and each
card as its place in the deck, such as "Card 2 of 6". Give a `Deck.Card` an
`aria-label` to have it announced by name instead, such as "Light study, 2 of
6"; the card is then exposed as a labelled group.

## Cards that arrive later

A new card rises into view when it joins the stack behind the current card.
If a fetch fills an empty deck, the first card appears in place. Cards shown
on the first render or in an earlier cycle also appear in place. Set
`enter="none"` to skip the rise. Reduced motion skips it automatically.

```tsx
<Deck aria-label="Results" mode="finite" enter="rise" style={{ height: 320, width: 240 }}>
  {results.map((result) => (
    <Deck.Card aria-label={result.title} key={result.id}>
      {result.title}
    </Deck.Card>
  ))}
  <Deck.Empty>Waiting for more</Deck.Empty>
</Deck>
```

## Optimized images

Deck renders card children unchanged. If your cards contain images, compose the
image component your app already uses. In Next.js, put `next/image` `Image`
inside each `Deck.Card`:

```tsx
"use client";

import { Deck } from "@patternmode/deck";
import Image from "next/image";

import "@patternmode/deck/styles.css";

export function ImageDeck({ items }: { items: { alt: string; id: string; src: string }[] }) {
  return (
    <Deck aria-label="Project images" mode="cycle" style={{ height: 400, width: 300 }}>
      {items.map((item, index) => (
        <Deck.Card aria-label={item.alt} key={item.id}>
          <Image
            alt={item.alt}
            fill
            fetchPriority={index === 0 ? "high" : "auto"}
            loading={index === 0 ? "eager" : "lazy"}
            sizes="(max-width: 640px) 78vw, 420px"
            src={item.src}
          />
        </Deck.Card>
      ))}
    </Deck>
  );
}
```
