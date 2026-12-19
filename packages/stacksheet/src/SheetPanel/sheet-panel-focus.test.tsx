// @vitest-environment jsdom
import { setTimeout as sleep } from "node:timers/promises";
import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { createRef } from "react";
import type { ReactNode } from "react";
import type { FocusTrapProps } from "focus-trap-react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ModalFocusTrap } from "./sheet-panel-focus";

type FocusTrapOptions = NonNullable<FocusTrapProps["focusTrapOptions"]>;

// SAFETY: an empty options object until the first render of the stand-in records the real ones.
const trapOptions = vi.hoisted(() => ({ current: {} as FocusTrapOptions }));

// oxlint-disable-next-line anti-slop/no-module-mocking -- jsdom has no layout, so the real focus trap finds no tabbable element and throws; the stand-in shows whether the trap is on, whether it is paused, and what it was asked to do.
vi.mock(import("focus-trap-react"), () => ({
  FocusTrap: ({
    active,
    children,
    focusTrapOptions,
    paused,
  }: {
    active?: boolean;
    children: ReactNode;
    focusTrapOptions?: FocusTrapOptions;
    paused?: boolean;
  }) => {
    trapOptions.current = focusTrapOptions ?? {};
    return (
      <div data-active={String(active)} data-paused={String(paused)} data-testid="trap">
        {children}
      </div>
    );
  },
}));

const renderTrap = (active = true, content: ReactNode = <button type="button">Inside</button>) => {
  const panelRef = createRef<HTMLDivElement>();
  render(
    <ModalFocusTrap active={active} enabled fallbackRef={panelRef}>
      <div data-testid="panel" ref={panelRef} tabIndex={-1}>
        {content}
      </div>
    </ModalFocusTrap>,
  );
  return screen.getByTestId("trap");
};

/** A floating layer portalled to the body, outside the panel. */
const mountLayer = (attributes: Record<string, string>): HTMLButtonElement => {
  const layer = document.createElement("div");
  for (const [name, value] of Object.entries(attributes)) {
    layer.setAttribute(name, value);
  }
  const button = document.createElement("button");
  layer.append(button);
  document.body.append(layer);
  return button;
};

/** Where the trap would send focus on activating, or to pull it back in. */
type InitialFocus = Extract<
  FocusTrapOptions["initialFocus"],
  (...args: never[]) => HTMLElement | SVGElement | string | false
>;

const resolveInitialFocus = (): ReturnType<InitialFocus> => {
  const { initialFocus } = trapOptions.current;
  expect(initialFocus).toBeInstanceOf(Function);
  // SAFETY: checked just above to be a function, the only form ModalFocusTrap passes.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- `toBeInstanceOf` doesn't narrow the type.
  return (initialFocus as InitialFocus)();
};

/** Let the opening frame paint (a rAF, then a task). */
const paint = async () => {
  await act(async () => {
    await sleep(40);
  });
};

const focus = async (element: HTMLElement) => {
  await act(async () => {
    element.focus();
    await Promise.resolve();
  });
};

describe(ModalFocusTrap, () => {
  afterEach(() => {
    cleanup();
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it("pauses while a Base UI popup without a dialog role holds focus", async () => {
    const trap = renderTrap();
    await paint();
    await focus(mountLayer({ "data-open": "" }));
    expect([trap.dataset.active, trap.dataset.paused]).toStrictEqual(["true", "true"]);
  });

  it("pauses for a custom layer marked data-stacksheet-layer-exempt", async () => {
    const trap = renderTrap();
    await paint();
    await focus(mountLayer({ "data-stacksheet-layer-exempt": "" }));
    expect(trap).toHaveAttribute("data-paused", "true");
  });

  it("resumes when focus leaves the layer for the body", async () => {
    const trap = renderTrap();
    await paint();
    const inLayer = mountLayer({ "data-open": "", role: "dialog" });
    await focus(inLayer);
    expect(trap).toHaveAttribute("data-paused", "true");
    await act(async () => {
      inLayer.blur();
      await Promise.resolve();
    });
    expect([trap.dataset.active, trap.dataset.paused]).toStrictEqual(["true", "false"]);
  });

  it("starts only once the opening frame has painted and no layer over it has focus", async () => {
    const trap = renderTrap();
    // A layer takes focus before the first paint.
    const early = mountLayer({ "data-open": "", role: "dialog" });
    await focus(early);
    await paint();
    // Started while paused, focus-trap-react would never apply a later pause.
    expect(trap).toHaveAttribute("data-active", "false");
    await act(async () => {
      early.blur();
      await Promise.resolve();
    });
    expect([trap.dataset.active, trap.dataset.paused]).toStrictEqual(["true", "false"]);
    // Started, a layer opened inside the Sheet pauses it.
    await focus(mountLayer({ "data-open": "", role: "dialog" }));
    expect([trap.dataset.active, trap.dataset.paused]).toStrictEqual(["true", "true"]);
  });

  it("does not listen for focus while the panel is inactive", () => {
    const addEventListener = vi.spyOn(document, "addEventListener");
    renderTrap(false);
    expect(addEventListener).not.toHaveBeenCalledWith("focusin", expect.anything(), true);
  });

  it("moves focus into the panel in the commit that makes it active", () => {
    renderTrap();
    expect(screen.getByTestId("panel")).toHaveFocus();
  });

  it("leaves focus where the Sheet's content put it", () => {
    // oxlint-disable-next-line jsx-a11y/no-autofocus -- the case under test: content that focuses itself.
    renderTrap(true, <input aria-label="Name" autoFocus />);
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus();
  });

  it("waits for the opening frame to paint before scanning for tabbable elements", async () => {
    const trap = renderTrap();
    expect(trapOptions.current.preventScroll).toBe(true);
    expect(trap).toHaveAttribute("data-active", "false");
    await paint();
    expect(trap).toHaveAttribute("data-active", "true");
  });

  it("pulls focus back into the panel when it escapes", async () => {
    renderTrap();
    const panel = screen.getByTestId("panel");
    // Activating the trap leaves focus where it already is, inside the panel.
    expect(resolveInitialFocus()).toBe(panel);
    const outside = mountLayer({});
    await focus(outside);
    // Escaped, or a layer over the Sheet closed onto the page: back to the panel.
    expect(resolveInitialFocus()).toBe(panel);
  });

  it("leaves focus in a layer that opened over the Sheet before the trap was ready", async () => {
    renderTrap();
    await focus(mountLayer({ "data-open": "", role: "dialog" }));
    expect(resolveInitialFocus()).toBe(false);
  });
});
