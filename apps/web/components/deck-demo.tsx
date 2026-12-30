"use client";

import { Deck } from "@patternmode/deck";
import Image from "next/image";
import { useState } from "react";

import { apertoMedia } from "@/lib/aperto-media";

import "@patternmode/deck/styles.css";
import "./deck-demo.css";

const count = apertoMedia.length;

const Arrow = ({
  label,
  onClick,
  symbol,
}: {
  label: string;
  onClick: () => void;
  symbol: string;
}) => (
  <button aria-label={label} className="deck-arrow" onClick={onClick} type="button">
    {symbol}
  </button>
);

export const DeckDemo = () => {
  const [index, setIndex] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  const step = (by: number) => {
    const next = (index + by + count) % count;
    const photo = apertoMedia[next];

    if (photo === undefined) {
      throw new Error(`No photograph at index ${next}`);
    }

    setIndex(next);
    setAnnouncement(`${photo.title}, ${next + 1} of ${count}`);
  };

  return (
    <div className="deck-demo">
      <Deck
        aria-label="Photographs"
        className="deck-surface"
        index={index}
        mode="cycle"
        onIndexChange={(next) => {
          setIndex(next);
          setAnnouncement("");
        }}
        rotation={0}
        visibleCount={3}
      >
        {apertoMedia.map((item, position) => (
          <Deck.Card aria-label={item.title} className="deck-card" key={item.id}>
            <span className="deck-card-image">
              <Image
                alt={item.alt}
                draggable={false}
                fill
                fetchPriority={position === 0 ? "high" : "auto"}
                loading={position === 0 ? "eager" : "lazy"}
                sizes="300px"
                src={item.thumbnailSrc ?? item.src}
              />
            </span>
            <span className="deck-card-caption">
              <span className="deck-card-title">{item.title}</span>
              <span className="deck-card-count">
                {position + 1} of {count}
              </span>
            </span>
          </Deck.Card>
        ))}
      </Deck>

      <div className="deck-side">
        <div className="deck-arrows">
          <Arrow
            label="Previous card"
            onClick={() => {
              step(-1);
            }}
            symbol="←"
          />
          <Arrow
            label="Next card"
            onClick={() => {
              step(1);
            }}
            symbol="→"
          />
        </div>
        <span aria-live="polite" className="sr-only">
          {announcement}
        </span>
      </div>
    </div>
  );
};
