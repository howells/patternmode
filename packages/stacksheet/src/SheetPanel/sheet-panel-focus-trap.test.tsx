// @vitest-environment jsdom
import { setTimeout as sleep } from "node:timers/promises";

import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { FocusTrap } from "focus-trap-react";
import { createRef } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { ModalFocusTrap } from "./sheet-panel-focus";

/** Let the trap activate and focus settle. */
const paint = async () => {
  await act(async () => {
    await sleep(40);
  });
};

describe("ModalFocusTrap with the real focus trap", () => {
  afterEach(() => {
    cleanup();
    document.body.replaceChildren();
  });

  it("leaves a trap beneath it paused while a layer over the Sheet has focus", async () => {
    // A modal of the app's own, under the Sheet, trapping focus with the same library.
    const panelRef = createRef<HTMLDivElement>();
    render(
      <>
        <FocusTrap
          active
          focusTrapOptions={{
            fallbackFocus: () => screen.getByTestId("modal"),
            tabbableOptions: { displayCheck: "none" },
          }}
        >
          <div data-testid="modal" tabIndex={-1}>
            <button type="button">In the modal</button>
          </div>
        </FocusTrap>
        <ModalFocusTrap active enabled fallbackRef={panelRef}>
          <div data-testid="panel" ref={panelRef} tabIndex={-1}>
            {/* A layer the Sheet opened over itself. */}
            <div data-stacksheet-layer-exempt="">
              <button type="button">In the nested dialog</button>
            </div>
          </div>
        </ModalFocusTrap>
      </>,
    );
    await paint();

    expect(screen.getByTestId("panel")).toHaveFocus();

    const nested = screen.getByRole("button", { name: "In the nested dialog" });
    await act(async () => {
      nested.focus();
      await sleep(0);
    });
    await paint();

    // The Sheet's trap steps aside without waking the modal's trap beneath it.
    expect(nested).toHaveFocus();
  });

  it("lets a dialog opened outside the Panel take and keep focus", async () => {
    const panelRef = createRef<HTMLDivElement>();
    render(
      <>
        <ModalFocusTrap active enabled fallbackRef={panelRef}>
          <div data-testid="panel" ref={panelRef} tabIndex={-1}>
            <button type="button">Rename</button>
          </div>
        </ModalFocusTrap>
        <dialog data-open="" open>
          <input aria-label="Name" />
        </dialog>
      </>,
    );
    await paint();
    const field = screen.getByLabelText("Name");
    await act(async () => {
      field.focus();
      await sleep(0);
    });

    expect(field).toHaveFocus();

    await paint();

    expect(field).toHaveFocus();

    // Back in the Sheet, the trap holds again.
    const opener = screen.getByRole("button", { name: "Rename" });
    await act(async () => {
      opener.focus();
      await sleep(0);
    });
    await paint();

    expect(field).not.toHaveFocus();
    expect(opener).toHaveFocus();
  });

  it("leaves focus with a dialog opened while the trap is resuming", async () => {
    const panelRef = createRef<HTMLDivElement>();
    render(
      <>
        <ModalFocusTrap active enabled fallbackRef={panelRef}>
          <div data-testid="panel" ref={panelRef} tabIndex={-1}>
            <button type="button">Actions</button>
          </div>
        </ModalFocusTrap>
        <div data-stacksheet-layer-exempt="">
          <button type="button">Rename</button>
          <input aria-label="Name" />
        </div>
      </>,
    );
    await paint();
    act(() => {
      screen.getByRole("button", { name: "Rename" }).focus();
    });
    // The menu closes and the trap resumes, which focuses the Panel a moment later.
    act(() => {
      screen.getByRole("button", { name: "Actions" }).focus();
    });
    const field = screen.getByLabelText("Name");
    // jsdom has no layout, and the trap passes over anything without a box.
    Object.defineProperty(field, "getClientRects", { value: () => [{}] });
    act(() => {
      field.focus();
    });
    await paint();

    expect(field).toHaveFocus();
  });

  it("takes focus from the trapped dialog it was opened from", async () => {
    const panelRef = createRef<HTMLDivElement>();

    const app = (sheetOpen: boolean) => (
      <>
        <FocusTrap
          active
          focusTrapOptions={{
            fallbackFocus: () => screen.getByTestId("opener-dialog"),
            tabbableOptions: { displayCheck: "none" },
          }}
        >
          <dialog data-open="" data-testid="opener-dialog" open tabIndex={-1}>
            <button type="button">Open sheet</button>
          </dialog>
        </FocusTrap>
        {sheetOpen ? (
          <ModalFocusTrap active enabled fallbackRef={panelRef}>
            <div data-testid="panel" ref={panelRef} tabIndex={-1}>
              <button type="button">Inside</button>
            </div>
          </ModalFocusTrap>
        ) : null}
      </>
    );

    const { rerender } = render(app(false));
    const opener = screen.getByRole("button", { name: "Open sheet" });
    await act(async () => {
      opener.focus();
      await sleep(0);
    });
    rerender(app(true));
    await paint();

    expect(screen.getByTestId("panel")).toHaveFocus();

    // Trapped in the Sheet now: the dialog beneath can't have focus back.
    await act(async () => {
      opener.focus();
      await sleep(0);
    });

    expect(opener).not.toHaveFocus();
  });

  it("keeps focus in a Sheet pushed over one opened from a trapped dialog", async () => {
    const first = createRef<HTMLDivElement>();
    const second = createRef<HTMLDivElement>();

    const app = (pushed: boolean) => (
      <>
        <FocusTrap
          active
          focusTrapOptions={{
            fallbackFocus: () => screen.getByTestId("opener-dialog"),
            tabbableOptions: { displayCheck: "none" },
          }}
        >
          <dialog data-open="" data-testid="opener-dialog" open tabIndex={-1}>
            <button type="button">Open sheet</button>
          </dialog>
        </FocusTrap>
        <ModalFocusTrap active={!pushed} enabled fallbackRef={first}>
          <div data-testid="first" ref={first} tabIndex={-1}>
            <button type="button">Push</button>
          </div>
        </ModalFocusTrap>
        {pushed ? (
          <ModalFocusTrap active enabled fallbackRef={second}>
            <div data-testid="second" ref={second} tabIndex={-1}>
              <button type="button">Inside the second</button>
            </div>
          </ModalFocusTrap>
        ) : null}
      </>
    );

    const { rerender } = render(app(false));
    await paint();

    expect(screen.getByTestId("first")).toHaveFocus();

    rerender(app(true));
    await paint();

    expect(screen.getByTestId("second")).toHaveFocus();
  });
});
