// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Deck } from "./index";

// Keep Motion's real AnimatePresence. Exiting cards stay mounted during the animation.
describe("Deck during exit", () => {
  afterEach(cleanup);

  it("keeps only the current card interactive when keys repeat faster than exits", () => {
    render(
      <Deck aria-label="Rooms">
        {["Hall", "Study", "Studio"].map((room) => (
          <Deck.Card aria-label={room} key={room}>
            <button type="button">{room}</button>
          </Deck.Card>
        ))}
      </Deck>,
    );
    const slider = screen.getByRole("slider");
    slider.focus();

    for (const room of ["Study", "Studio", "Hall", "Study", "Studio"]) {
      fireEvent.keyDown(slider, { key: "ArrowRight" });

      expect(screen.getByRole("button")).toHaveAccessibleName(room);
      expect(screen.getByRole("group")).toHaveAttribute("data-active", "true");
      expect(slider).toHaveFocus();
    }
  });

  it("makes the outgoing card inert and exposes no cards when exhausted", () => {
    render(
      <Deck aria-label="Rooms" mode="finite">
        <Deck.Card aria-label="Hall" key="hall">
          Hall
        </Deck.Card>
        <Deck.Card aria-label="Study" key="study">
          Study
        </Deck.Card>
        <Deck.Empty>No rooms left</Deck.Empty>
      </Deck>,
    );
    const slider = screen.getByRole("slider");
    const hall = screen.getByRole("group", { name: "Hall" });
    fireEvent.keyDown(slider, { key: "ArrowRight" });

    expect(hall).toHaveAttribute("inert");
    expect(hall).toHaveAttribute("data-active", "false");

    const study = screen.getByRole("group", { name: "Study" });

    fireEvent.keyDown(slider, { key: "ArrowLeft" });

    expect([hall.dataset.direction, study.dataset.direction]).toStrictEqual(["right", "left"]);
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    expect(slider).toHaveAttribute("aria-valuetext", "No cards");
  });
});
