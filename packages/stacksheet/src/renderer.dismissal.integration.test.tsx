// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createElement, Fragment } from "react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createStacksheet } from "./index";
import type { CloseReason } from "./index";

// oxlint-disable-next-line anti-slop/no-module-mocking -- jsdom has no layout, so the real focus trap finds no tabbable element and throws; the stand-in renders its children unchanged.
vi.mock(import("focus-trap-react"), () => ({
  FocusTrap: ({ children }: { children: ReactNode }) => createElement(Fragment, null, children),
}));

const GuardedSheet = () => <p>Unsaved draft</p>;

const getBackdrop = (): Element => {
  const backdrop = document.querySelector(".patternmode-stacksheet__backdrop");

  if (backdrop === null) {
    throw new Error("No backdrop is rendered");
  }

  return backdrop;
};

describe("StacksheetProvider onDismiss", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn<(query: string) => Partial<MediaQueryList>>((query) => ({
        addEventListener: vi.fn<() => void>(),
        matches: false,
        media: query,
        removeEventListener: vi.fn<() => void>(),
      })),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("reports each dismissal and leaves closing to the app", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn<(reason: CloseReason) => void>();
    const { StacksheetProvider, store } = createStacksheet();
    render(<StacksheetProvider onDismiss={onDismiss}>{null}</StacksheetProvider>);
    act(() => {
      store.getState().open(GuardedSheet, {}, { ariaLabel: "Guarded sheet" });
    });
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Close" }));
    await user.click(getBackdrop());

    expect(onDismiss.mock.calls).toStrictEqual([["escape"], ["programmatic"], ["backdrop"]]);
    expect(store.getState().stack).toHaveLength(1);
    expect(screen.getByRole("dialog", { name: "Guarded sheet" })).toBeInTheDocument();

    act(() => {
      store.getState().close();
    });

    expect(store.getState().stack).toHaveLength(0);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
