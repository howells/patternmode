// @vitest-environment jsdom
import { setTimeout as sleep } from "node:timers/promises";
import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { FocusTrap } from "focus-trap-react";
import { createRef } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { ModalFocusTrap } from "./sheet-panel-focus";

/** Let the opening frame paint (a rAF, then a task). */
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
});
