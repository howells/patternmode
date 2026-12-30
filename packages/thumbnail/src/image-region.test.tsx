// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ImageRegion } from "./index";
import type { ImagePoint, ImageRegionAction, ImageRegionValue } from "./index";

const initial = { h: 0.5, w: 0.5, x: 0.25, y: 0.25 };

const pointer = (clientX: number, clientY: number) => ({
  button: 0,
  clientX,
  clientY,
  isPrimary: true,
  pointerId: 7,
  pointerType: "mouse",
});

const setup = (start: ImageRegionValue | null = initial, drawOnTouch = true) => {
  const onChange = vi.fn<(area: ImageRegionValue | null, kind: ImageRegionAction) => void>();

  const onCommit = vi.fn<(area: ImageRegionValue | null, kind: ImageRegionAction) => void>();

  const onPoint = vi.fn<(point: ImagePoint) => void>();

  const Demo = () => {
    const [value, setValue] = useState(start);

    return (
      <ImageRegion
        drawOnTouch={drawOnTouch}
        label="Choose on photo"
        onChange={onChange}
        onCommit={(next, kind) => {
          onCommit(next, kind);
          setValue(next);
        }}
        onPoint={onPoint}
        value={value}
      />
    );
  };

  render(<Demo />);
  const surface = screen.getByRole("button", { name: "Choose on photo" });
  surface.getBoundingClientRect = () => new DOMRect(0, 0, 400, 300);

  return { onChange, onCommit, onPoint, surface };
};

describe(ImageRegion, () => {
  afterEach(cleanup);

  it("reserves the focus ring for keyboard use after a drag", () => {
    const { surface } = setup();
    fireEvent.pointerDown(surface, pointer(20, 15));
    fireEvent.pointerUp(surface, pointer(320, 240));

    expect(Object.hasOwn(surface.dataset, "pointerFocus")).toBe(true);

    fireEvent.keyDown(surface, { key: "ArrowRight" });

    expect(Object.hasOwn(surface.dataset, "pointerFocus")).toBe(false);
  });

  it("reports only the release, not the last move or trailing click", () => {
    const { onCommit, onPoint, surface } = setup();
    fireEvent.pointerDown(surface, pointer(20, 15));
    fireEvent.pointerMove(surface, pointer(140, 60));

    expect(onCommit).not.toHaveBeenCalled();

    fireEvent.pointerUp(surface, pointer(320, 240));
    fireEvent.click(surface, { detail: 1 });

    expect(onCommit).toHaveBeenCalledExactlyOnceWith(
      { h: 0.75, w: 0.75, x: 0.05, y: 0.05 },
      "draw",
    );
    expect(onPoint).not.toHaveBeenCalled();
  });

  it("accepts a small slip, never treats a narrow swipe as a point", () => {
    const { onCommit, onPoint, surface } = setup();
    fireEvent.pointerDown(surface, pointer(10, 10));
    fireEvent.pointerUp(surface, pointer(130, 12));
    fireEvent.click(surface, { detail: 1 });

    expect(onPoint).not.toHaveBeenCalled();

    fireEvent.pointerDown(surface, pointer(198, 152));
    fireEvent.pointerUp(surface, pointer(200, 150));
    fireEvent.click(surface, { detail: 1 });

    expect(onPoint).toHaveBeenCalledExactlyOnceWith({ x: 0.5, y: 0.5 });
    expect(onCommit).not.toHaveBeenCalled();
  });

  it.each(["cancel", "loss", "Escape", "second contact", "blur"])(
    "restores the previous area on %s",
    (reason) => {
      const { onChange, onCommit, onPoint, surface } = setup();

      for (const [x, y] of [
        [20, 15],
        [200, 150],
        [300, 225],
      ] as const) {
        fireEvent.pointerDown(surface, pointer(x, y));
        fireEvent.pointerMove(surface, pointer(x + 60, y + 45));
        const kind = surface.parentElement?.dataset.editing;

        expect(kind).toBeDefined();
        expect(onChange).toHaveBeenLastCalledWith(expect.any(Object), kind);

        if (reason === "cancel") {
          fireEvent.pointerCancel(surface, pointer(0, 0));
        } else if (reason === "loss") {
          fireEvent.lostPointerCapture(surface, pointer(0, 0));
        } else if (reason === "Escape") {
          fireEvent.keyDown(surface, { key: "Escape" });
        } else if (reason === "blur") {
          fireEvent.blur(window);
        } else {
          fireEvent.pointerDown(document.body, {
            ...pointer(5, 20),
            isPrimary: false,
            pointerId: 8,
          });
        }

        fireEvent.pointerUp(surface, pointer(390, 280));
        fireEvent.click(surface, { detail: 1 });

        expect(surface.parentElement?.dataset.editing).toBeUndefined();
        expect(onChange).toHaveBeenLastCalledWith(initial, kind);
      }

      expect(onCommit).not.toHaveBeenCalled();
      expect(onPoint).not.toHaveBeenCalled();

      fireEvent.pointerDown(surface, pointer(40, 30));
      fireEvent.pointerUp(surface, pointer(40, 30));

      expect(onPoint).toHaveBeenCalledExactlyOnceWith({ x: 0.1, y: 0.1 });
    },
  );

  it("keeps taps and ignores finger drags in scroll mode", () => {
    const { onCommit, onPoint, surface } = setup(null, false);
    fireEvent.pointerDown(surface, {
      ...pointer(30, 15),
      pointerType: "touch",
    });
    fireEvent.pointerUp(surface, {
      ...pointer(190, 180),
      pointerType: "touch",
    });

    expect(onPoint).not.toHaveBeenCalled();
    expect(onCommit).not.toHaveBeenCalled();

    fireEvent.pointerDown(surface, {
      ...pointer(40, 30),
      pointerType: "touch",
    });
    fireEvent.pointerUp(surface, { ...pointer(40, 30), pointerType: "touch" });

    expect(onPoint).toHaveBeenCalledExactlyOnceWith({ x: 0.1, y: 0.1 });
  });

  it("samples the middle without replacing any pins when no area is active", async () => {
    const user = userEvent.setup();
    const { onCommit, onPoint, surface } = setup(null);
    await user.tab();

    expect(document.activeElement).toBe(surface);

    await user.keyboard("{Enter}");

    expect(onPoint).toHaveBeenCalledExactlyOnceWith({ x: 0.5, y: 0.5 });
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("starts an area with an arrow, moves it and samples its middle", async () => {
    const user = userEvent.setup();
    const { onCommit, onPoint } = setup(null);
    await user.tab();
    await user.keyboard("{ArrowRight}");

    expect(onCommit).toHaveBeenCalledExactlyOnceWith(initial, "draw");

    await user.keyboard("{ArrowRight>3/}");

    expect(onCommit).toHaveBeenCalledTimes(2);
    expect(onCommit).toHaveBeenLastCalledWith({ ...initial, x: 0.28 }, "move");

    await user.keyboard("{Enter}");

    expect(onPoint).toHaveBeenLastCalledWith({ x: 0.53, y: 0.5 });
  });

  it("starts a selection with Enter when the app only reads areas", async () => {
    const onCommit = vi.fn<(area: ImageRegionValue | null, kind: ImageRegionAction) => void>();

    render(<ImageRegion label="Select an area" onCommit={onCommit} value={null} />);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard("{Enter}");

    expect(onCommit).toHaveBeenCalledExactlyOnceWith(initial, "draw");
  });

  it("undoes a preview for a narrow draw and an interrupted keyboard edit", () => {
    const { onChange, onCommit, surface } = setup(null);
    fireEvent.pointerDown(surface, pointer(10, 10));
    fireEvent.pointerMove(surface, pointer(180, 130));
    fireEvent.pointerUp(surface, pointer(210, 11));

    expect(onChange).toHaveBeenLastCalledWith(null, "draw");

    fireEvent.keyDown(surface, { key: "ArrowLeft" });

    expect(onChange).toHaveBeenLastCalledWith(initial, "draw");

    fireEvent.keyDown(surface, { key: "Escape" });

    expect(onChange).toHaveBeenLastCalledWith(null, "draw");
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("keeps the original area when a preview feeds back into value", () => {
    const commit = vi.fn<(area: ImageRegionValue | null) => void>();

    const Demo = () => {
      const [area, setArea] = useState<ImageRegionValue | null>(initial);

      return <ImageRegion label="Area" value={area} onChange={setArea} onCommit={commit} />;
    };

    render(<Demo />);
    const photo = screen.getByRole("button");
    photo.getBoundingClientRect = () => new DOMRect(0, 0, 400, 300);
    fireEvent.pointerDown(photo, pointer(200, 150));
    fireEvent.pointerMove(photo, pointer(240, 180));
    fireEvent.pointerCancel(photo, pointer(240, 180));

    expect(screen.getByRole("slider", { name: "Left edge" }).getAttribute("aria-valuetext")).toBe(
      "25%",
    );

    fireEvent.pointerDown(photo, pointer(200, 150));
    fireEvent.pointerMove(photo, pointer(240, 180));
    fireEvent.pointerUp(photo, pointer(240, 180));

    expect(commit).toHaveBeenCalledExactlyOnceWith({ ...initial, x: 0.35, y: 0.35 }, "move");
  });

  it("resizes and clears from a keyboard edge control", async () => {
    const user = userEvent.setup();
    const { onCommit } = setup();
    await user.tab();
    await user.tab();

    expect(document.activeElement).toBe(screen.getByRole("slider", { name: "Left edge" }));

    await user.keyboard("{ArrowRight}");

    expect(onCommit).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ w: 0.49 }),
      "resize",
    );

    await user.tab();
    await user.keyboard("{Delete}");

    expect(onCommit).toHaveBeenLastCalledWith(null, "clear");
    expect(screen.queryAllByRole("slider")).toHaveLength(0);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Choose on photo" }));
  });

  it("commits on blur but discards an interrupted key gesture", () => {
    const { onCommit, surface } = setup();
    fireEvent.keyDown(surface, { key: "ArrowRight" });
    fireEvent.keyDown(surface, { key: "Escape" });
    fireEvent.keyUp(surface, { key: "ArrowRight" });

    expect(onCommit).not.toHaveBeenCalled();

    fireEvent.keyDown(surface, { key: "ArrowLeft", shiftKey: true });
    fireEvent.blur(surface);
    fireEvent.keyUp(surface, { key: "ArrowLeft" });

    expect(onCommit).toHaveBeenCalledExactlyOnceWith({ ...initial, x: 0.15 }, "move");
  });
});
