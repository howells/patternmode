// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SearchField } from "./search-field";

const props = { label: "Search sources", placeholder: "Search", value: "" };

describe("list search", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it.each(["menu", "listbox", "dialog"])("leaves shortcuts inside a %s alone", (role) => {
    render(
      <>
        <SearchField {...props} onSearch={vi.fn<(value: string) => void>()} />
        <div role={role}>
          <button type="button">Choose</button>
        </div>
      </>,
    );
    const button = screen.getByRole("button");
    button.focus();

    expect(fireEvent.keyDown(button, { key: "/" })).toBe(true);
    expect(document.activeElement).toBe(button);

    const search = screen.getByRole("searchbox");

    expect(search.getAttribute("aria-keyshortcuts")).toBe("/");

    fireEvent.keyDown(document.body, { key: "/" });

    expect(document.activeElement).toBe(search);
  });

  it("keeps typing through multiple outstanding searches and still honours Back", () => {
    vi.useFakeTimers();
    const onSearch = vi.fn<(value: string) => void>();

    const field = (value: string) => <SearchField {...props} onSearch={onSearch} value={value} />;

    const { rerender } = render(field(""));
    const input = screen.getByRole("searchbox");

    for (const value of ["oak", "oak table"]) {
      fireEvent.change(input, { target: { value } });
      fireEvent.keyDown(input, { key: "Enter" });
    }

    fireEvent.change(input, { target: { value: "oak table leg" } });
    rerender(field("oak"));

    expect(input).toHaveProperty("value", "oak table leg");

    rerender(field("oak table"));

    expect(input).toHaveProperty("value", "oak table leg");

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onSearch.mock.calls).toStrictEqual([["oak"], ["oak table"], ["oak table leg"]]);

    rerender(field("oak table leg"));
    rerender(field("oak"));

    expect(input).toHaveProperty("value", "oak");

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onSearch).toHaveBeenCalledTimes(3);
  });

  it("keeps a new draft when the last two responses arrive in reverse", () => {
    vi.useFakeTimers();
    const onSearch = vi.fn<(value: string) => void>();

    const field = (value: string) => <SearchField {...props} onSearch={onSearch} value={value} />;

    const { rerender } = render(field(""));
    const input = screen.getByRole("searchbox");

    for (const value of ["oak", "oak table"]) {
      fireEvent.change(input, { target: { value } });
      fireEvent.keyDown(input, { key: "Enter" });
    }

    rerender(field("oak table"));
    fireEvent.change(input, { target: { value: "oak table leg" } });
    rerender(field("oak"));

    expect(input).toHaveProperty("value", "oak table leg");

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onSearch.mock.calls).toStrictEqual([["oak"], ["oak table"], ["oak table leg"]]);
  });

  it("lets the input method finish before searching, even when conversion pauses", () => {
    vi.useFakeTimers();
    const onSearch = vi.fn<(value: string) => void>();
    render(<SearchField {...props} onSearch={onSearch} shortcut={false} />);
    const input = screen.getByRole("searchbox");

    expect(input.hasAttribute("aria-keyshortcuts")).toBe(false);

    input.focus();
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: "いし" } });
    fireEvent.keyDown(input, { isComposing: true, key: "Enter" });
    fireEvent.keyDown(input, { isComposing: true, key: "Escape" });
    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(document.activeElement).toBe(input);
    expect(onSearch).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "石" } });
    fireEvent.compositionEnd(input);
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onSearch).toHaveBeenCalledExactlyOnceWith("石");
  });
});
