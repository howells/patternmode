import { Children, Fragment, isValidElement } from "react";
import type { ReactElement, ReactNode } from "react";

import type { DeckCardElement, DeckCardProps, DeckEmptyElement, DeckEmptyProps } from "../types";
import { DeckCard } from "./deck-card";
import { DeckEmpty } from "./deck-empty";

interface DeckChildrenResult {
  cards: DeckItemWithElement[];
  empty: DeckEmptyElement | null;
}

const isFragmentElement = (
  child: ReactNode,
): child is ReactElement<{ children?: ReactNode }, typeof Fragment> =>
  isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment;

const isDeckCardElement = (child: ReactNode): child is DeckCardElement =>
  isValidElement<DeckCardProps>(child) && child.type === DeckCard;

const isDeckEmptyElement = (child: ReactNode): child is DeckEmptyElement =>
  isValidElement<DeckEmptyProps>(child) && child.type === DeckEmpty;

export const useDeckChildren = (children: ReactNode, generatedId: string): DeckChildrenResult => {
  const cards: DeckItemWithElement[] = [];
  let empty: DeckEmptyElement | null = null;
  let warnedUnsupportedChild = false;

  const collectDeckChildren = (node: ReactNode) => {
    // oxlint-disable-next-line react/no-react-children -- Deck finds its cards and empty state by element identity, including inside fragments, arrays and iterables; Children.forEach is React's own walk of all of those.
    Children.forEach(node, (child) => {
      if (isFragmentElement(child)) {
        collectDeckChildren(child.props.children);

        return;
      }

      if (isDeckCardElement(child)) {
        // Generated ids use the running card count so keyless cards in
        // sibling fragments never collide on a shared per-fragment index.
        const id =
          child.key === null ? `${generatedId}-${cards.length}` : child.key.replace(/^\.\$/u, "");

        cards.push({ element: child, id });

        return;
      }

      if (isDeckEmptyElement(child)) {
        empty = child;

        return;
      }

      if (!warnedUnsupportedChild) {
        warnedUnsupportedChild = true;
        console.warn(
          "Deck.Card must be a direct child of Deck. Fragments are supported, but wrapper elements are ignored.",
        );
      }
    });
  };

  collectDeckChildren(children);

  return { cards, empty };
};

interface DeckItemWithElement {
  element: DeckCardElement;
  id: string;
}
