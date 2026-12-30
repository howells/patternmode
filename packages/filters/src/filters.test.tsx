// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AddFilter } from "./add-filter";
import { FilterChip } from "./filter-chip";
import type { FilterRule } from "./filter-rules";
import { FilterToolbar } from "./filter-toolbar";
import { RuleEditor } from "./rule-editor";
import { SearchField } from "./search-field";
import { PageRange, ToolbarPages } from "./toolbar-pages";

const noop = () => {
  // Intentionally empty test callback.
};

const ControlledSearch = ({ onCommit }: { onCommit: (value: string) => void }) => {
  const [value, setValue] = useState("");

  return (
    <SearchField
      delayMs={100}
      label="Search items"
      onSearch={(next) => {
        onCommit(next);
        setValue(next);
      }}
      placeholder="Search"
      value={value}
    />
  );
};

const TwoScopedToolbars = ({
  onPickA,
  onPickB,
}: {
  onPickA: (id: string) => void;
  onPickB: (id: string) => void;
}) => {
  const scopeA = useRef<HTMLDivElement>(null);
  const scopeB = useRef<HTMLDivElement>(null);

  return (
    <>
      <div data-testid="grid-a" ref={scopeA}>
        <SearchField label="Search A" onSearch={noop} placeholder="A" scopeRef={scopeA} value="" />
        <AddFilter fields={[{ id: "a", label: "Alpha" }]} onPick={onPickA} scopeRef={scopeA} />
      </div>
      <div data-testid="grid-b" ref={scopeB}>
        <SearchField label="Search B" onSearch={noop} placeholder="B" scopeRef={scopeB} value="" />
        <AddFilter fields={[{ id: "b", label: "Beta" }]} onPick={onPickB} scopeRef={scopeB} />
      </div>
    </>
  );
};

describe("filters UI", () => {
  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it("renders a sentence filter chip and removes it on click", () => {
    const onRemove = vi.fn<() => void>();

    render(
      <FilterToolbar>
        <FilterChip field="Status" onRemove={onRemove} operator="is any of" value="Spec ready" />
      </FilterToolbar>,
    );

    expect(screen.getByText("Status")).toBeDefined();
    expect(screen.getByText("is any of")).toBeDefined();
    expect(screen.getByText("Spec ready")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Remove Status filter" }));

    expect(onRemove).toHaveBeenCalledOnce();
  });

  it("waits for text composition to finish before committing a filter", () => {
    vi.useFakeTimers();
    const onChange = vi.fn<(rule: FilterRule) => void>();

    render(
      <RuleEditor
        delayMs={150}
        label="Item"
        onChange={onChange}
        rule={{ operator: "contains", value: "" }}
        spec={{ kind: "text", options: [] }}
      />,
    );

    const input = screen.getByRole("textbox", { name: "Item contains" });
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: "いし" } });
    fireEvent.keyDown(input, { isComposing: true, key: "Enter" });
    fireEvent.keyDown(input, { isComposing: true, key: "Escape" });
    fireEvent.blur(input);
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onChange).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "石" } });
    fireEvent.compositionEnd(input);
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onChange).toHaveBeenCalledExactlyOnceWith({ operator: "contains", value: "石" });
  });

  it("commits a draft before an outside press closes its chip", async () => {
    const events: string[] = [];
    render(
      <FilterChip
        field="Item"
        onOpenChange={(open) => {
          if (!open) {
            events.push("close");
          }
        }}
        onRemove={noop}
      >
        <RuleEditor
          delayMs={5000}
          label="Item"
          onChange={(rule) => {
            if (rule.operator === "contains") {
              events.push(rule.value);
            }
          }}
          rule={{ operator: "contains", value: "" }}
          spec={{ kind: "text", options: [] }}
        />
      </FilterChip>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Item" }));
    const input = await screen.findByRole("textbox", { name: "Item contains" });
    act(() => {
      input.focus();
    });
    fireEvent.change(input, { target: { value: "oak" } });
    fireEvent.pointerDown(document.body, { button: 0, pointerType: "mouse" });
    fireEvent.click(document.body);

    expect(events).toStrictEqual(["oak", "close"]);
  });

  it("commits SearchField once on Enter without a duplicate debounce fire", () => {
    vi.useFakeTimers();
    const onSearch = vi.fn<(value: string) => void>();

    render(
      <SearchField
        delayMs={150}
        label="Search items"
        onSearch={onSearch}
        placeholder="Search"
        value=""
      />,
    );

    const input = screen.getByRole("searchbox", { name: "Search items" });
    fireEvent.change(input, { target: { value: "  oak  " } });
    fireEvent.keyDown(input, { key: "Enter" });

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onSearch).toHaveBeenCalledExactlyOnceWith("oak");
  });

  it("preserves a trailing space in SearchField when controlled value echoes trimmed text", () => {
    vi.useFakeTimers();
    const onCommit = vi.fn<(value: string) => void>();

    render(<ControlledSearch onCommit={onCommit} />);

    const input = screen.getByRole("searchbox", { name: "Search items" });
    fireEvent.change(input, { target: { value: "oak " } });

    act(() => {
      vi.advanceTimersByTime(150);
    });

    expect(onCommit).toHaveBeenCalledWith("oak");
    expect(input instanceof HTMLInputElement && input.value).toBe("oak ");
  });

  it("scopes global shortcuts to the active grid and ignores open modals", () => {
    const onPickA = vi.fn<(id: string) => void>();
    const onPickB = vi.fn<(id: string) => void>();

    render(<TwoScopedToolbars onPickA={onPickA} onPickB={onPickB} />);

    fireEvent.pointerDown(screen.getByTestId("grid-b"));
    fireEvent.keyDown(document, { key: "/" });

    expect(document.activeElement).toBe(screen.getByRole("searchbox", { name: "Search B" }));

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    const modal = document.createElement("div");
    modal.setAttribute("aria-modal", "true");
    document.body.append(modal);

    try {
      fireEvent.keyDown(document, { key: "/" });

      expect(document.activeElement).not.toBe(screen.getByRole("searchbox", { name: "Search B" }));
    } finally {
      modal.remove();
    }
  });

  it("renders page range and hides AddFilter when no fields remain", () => {
    const onPick = vi.fn<(id: string) => void>();
    const onNext = vi.fn<() => void>();

    const { container } = render(
      <>
        <AddFilter fields={[]} onPick={onPick} />
        <ToolbarPages
          next={{ onClick: onNext }}
          previous={null}
          range={<PageRange count={25} start={1} total={120} />}
        />
      </>,
    );

    expect(container.textContent).toContain("1–25 of 120");
    expect(screen.queryByRole("button", { name: "Filter" })).toBeNull();
    expect(screen.getByRole("button", { name: "Previous page" }).hasAttribute("disabled")).toBe(
      true,
    );
    expect(screen.getByRole("button", { name: "Next page" }).hasAttribute("disabled")).toBe(false);
  });

  it("renders chevron icons inside href ToolbarPages links", () => {
    render(
      <ToolbarPages
        next={{ href: "/items?page=3" }}
        previous={{ href: "/items?page=1" }}
        range={<PageRange count={25} start={26} total={120} />}
      />,
    );

    const prev = screen.getByRole("link", { name: "Previous page" });
    const next = screen.getByRole("link", { name: "Next page" });

    expect(prev.getAttribute("href")).toBe("/items?page=1");
    expect(next.getAttribute("href")).toBe("/items?page=3");
    expect(prev.querySelector("svg")).not.toBeNull();
    expect(next.querySelector("svg")).not.toBeNull();
  });

  it("does not fire phantom onSearch on external reset or clobber typing on delayed echo", () => {
    vi.useFakeTimers();
    const onSearch = vi.fn<(value: string) => void>();

    const { rerender } = render(
      <SearchField
        delayMs={150}
        label="Search items"
        onSearch={onSearch}
        placeholder="Search"
        value=""
      />,
    );

    const input = screen.getByRole("searchbox", { name: "Search items" });
    fireEvent.change(input, { target: { value: "oak" } });

    act(() => {
      vi.advanceTimersByTime(150);
    });

    expect(onSearch).toHaveBeenCalledExactlyOnceWith("oak");

    // User keeps typing before the async "oak" echo arrives.
    fireEvent.change(input, { target: { value: "oak table" } });
    rerender(
      <SearchField
        delayMs={150}
        label="Search items"
        onSearch={onSearch}
        placeholder="Search"
        value="oak"
      />,
    );

    expect(input instanceof HTMLInputElement && input.value).toBe("oak table");

    act(() => {
      vi.advanceTimersByTime(150);
    });

    expect(onSearch).toHaveBeenLastCalledWith("oak table");

    // Parent syncs "oak table" then externally resets to "".
    rerender(
      <SearchField
        delayMs={150}
        label="Search items"
        onSearch={onSearch}
        placeholder="Search"
        value="oak table"
      />,
    );
    onSearch.mockClear();
    rerender(
      <SearchField
        delayMs={150}
        label="Search items"
        onSearch={onSearch}
        placeholder="Search"
        value=""
      />,
    );

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(input instanceof HTMLInputElement && input.value).toBe("");
    expect(onSearch).not.toHaveBeenCalled();
  });

  it("keeps a touch tap on a filter option eligible for a native click", () => {
    const onPick = vi.fn<(id: string) => void>();
    render(<AddFilter fields={[{ id: "status", label: "Status" }]} onPick={onPick} />);
    fireEvent.click(screen.getByRole("button", { name: "Filter" }));
    const option = screen.getByRole("option", { name: "Status" });

    // WebKit suppresses the tap's click if pointerdown is cancelled.
    expect(fireEvent.pointerDown(option, { isPrimary: true, pointerType: "touch" })).toBe(true);

    fireEvent.click(option);

    expect(onPick).toHaveBeenCalledExactlyOnceWith("status");
  });

  it("resets AddFilter open state when fields temporarily empty", () => {
    const onPick = vi.fn<(id: string) => void>();
    const fields = [{ id: "status", label: "Status" }];

    const { rerender } = render(<AddFilter fields={fields} onPick={onPick} />);

    fireEvent.click(screen.getByRole("button", { name: "Filter" }));

    expect(screen.getByRole("dialog", { name: "Add filter" })).toBeDefined();

    rerender(<AddFilter fields={[]} onPick={onPick} />);

    expect(screen.queryByRole("dialog", { name: "Add filter" })).toBeNull();

    rerender(<AddFilter fields={fields} onPick={onPick} />);

    expect(screen.queryByRole("dialog", { name: "Add filter" })).toBeNull();
  });
});
