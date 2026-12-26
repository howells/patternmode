import type { ApiSection } from "@/components/docs-blocks";

import { DeckDemo } from "@/components/deck-demo";
import { DeckVariants } from "@/components/deck-variants";
import { PackageDocs } from "@/components/package-docs";
import { componentMetadata } from "@/lib/catalogue";

export const metadata = componentMetadata("deck");

const deckApi: ApiSection[] = [
  {
    description: "Root deck with finite and cyclic advance modes.",
    name: "Deck",
    props: [
      {
        defaultValue: '"cycle"',
        description: "Whether cards wrap forever or exhaust into Deck.Empty.",
        name: "mode",
        type: '"cycle" | "finite"',
      },
      {
        description: "Controlled active card index.",
        name: "index",
        type: "number",
      },
      {
        defaultValue: "0",
        description: "Initial active card for uncontrolled decks.",
        name: "defaultIndex",
        type: "number",
      },
      {
        defaultValue: "3",
        description: "Number of cards rendered in the visual stack.",
        name: "visibleCount",
        type: "number",
      },
      {
        description: "Called when the active card advances by drag or keyboard.",
        name: "onAdvance",
        type: "(event: DeckAdvanceEvent) => void",
      },
    ],
  },
  {
    description: "A card child rendered into the animated stack.",
    name: "Deck.Card",
    props: [
      {
        description: 'Names the current card so the slider can announce "Light study, 2 of 6".',
        name: "aria-label",
        type: "string",
      },
      {
        description:
          "Card content rendered unchanged. Next.js consumers can place their own next/image Image inside the card.",
        name: "children",
        required: true,
        type: "ReactNode",
      },
      {
        description: "Class passed to the rendered motion card.",
        name: "className",
        type: "string",
      },
    ],
  },
];

const deckExample = `"use client";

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
}`;

export default function DeckPage() {
  return (
    <PackageDocs
      api={deckApi}
      caption="Drag or fling the top card, or focus it and press ← or →, to bring up the next. The buttons go back and forward."
      demo={<DeckDemo />}
      example={deckExample}
      installLead="Give the deck a size and its cards fill it. Children render unchanged, so use the image component your app already has."
      slug="deck"
      touchCaption="Swipe the top card either way to bring up the next. The buttons go back and forward."
      variants={<DeckVariants />}
    />
  );
}
