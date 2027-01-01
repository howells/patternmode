// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as publicApi from "./index";
import { Badge, Tag, TagCreationError, TagSelector } from "./index";
import type { TagItem } from "./types";

class ResizeObserverMock {
  observe = vi.fn<(target: Element) => void>();
  disconnect = vi.fn<() => void>();
  unobserve = vi.fn<(target: Element) => void>();
}

const options: TagItem[] = [
  { id: "accessible", label: "Accessible" },
  { id: "command", label: "Command menu" },
  { id: "keyboard", label: "Keyboard first" },
  { id: "duplicate-a", label: "Duplicate" },
  { id: "duplicate-b", label: "Duplicate" },
  { disabled: true, id: "locked", label: "Locked" },
];

const EMPTY_TAGS: TagItem[] = [];

const getOption = (index: number): TagItem => {
  const option = options[index];

  if (option === undefined) {
    throw new Error(`Missing test option at index ${index}.`);
  }

  return option;
};

const ControlledTagSelector = ({
  defaultValue = EMPTY_TAGS,
  onCreateItem,
  ...props
}: {
  defaultValue?: TagItem[];
  filterOption?: (item: TagItem, query: string) => boolean;
  name?: string;
  onCreateItem?: (label: string) => Promise<TagItem> | TagItem;
  onCreateItemError?: (error: TagCreationError) => void;
  options?: TagItem[];
  searchValue?: string;
  separators?: readonly string[];
  serializeItem?: (item: TagItem) => string;
}) => {
  const [value, setValue] = useState(defaultValue);

  return (
    <TagSelector
      aria-label="Project tags"
      onChange={setValue}
      onCreateItem={onCreateItem}
      options={props.options ?? options}
      placeholder="Select tags"
      value={value}
      {...props}
    />
  );
};

/* ScrollFrame owns its own `data-slot` and spreads consumer props before
   setting it, so a `data-slot` passed in from here would be silently dropped.
   The class is the published styling contract, so query that instead. */
const bySelectedScroll = (): HTMLElement => {
  const element = document.querySelector<HTMLElement>(".patternmode-tag-selector__scroll");

  if (!element) {
    throw new Error("expected the selected-tag scroll region");
  }

  return element;
};

const ComposableTags = ({ visible = options }: { visible?: TagItem[] }) => {
  const [value, setValue] = useState<TagItem[]>([]);

  return (
    <TagSelector.Root aria-label="Project tags" onChange={setValue} options={options} value={value}>
      <TagSelector.Trigger placeholder="Pick tags" />
      <TagSelector.Content>
        <TagSelector.Search />
        <TagSelector.List>
          {visible.map((item) => (
            <TagSelector.Option item={item} key={item.id} />
          ))}
        </TagSelector.List>
      </TagSelector.Content>
    </TagSelector.Root>
  );
};

describe(TagSelector, () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", ResizeObserverMock);
    // jsdom does not implement scrollIntoView; the active option effect calls it.
    Object.defineProperty(Element.prototype, "scrollIntoView", {
      configurable: true,
      value: vi.fn<(options?: ScrollIntoViewOptions) => void>(),
      writable: true,
    });
    // jsdom lacks the Web Animations API; Base UI's ScrollArea viewport (used by
    // the selected-tags ScrollFrame) calls getAnimations() from a scroll timer.
    Object.defineProperty(Element.prototype, "getAnimations", {
      configurable: true,
      value: vi.fn<() => Animation[]>(() => []),
      writable: true,
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("uses the shadcn badge base and lets tags extend badge variants", () => {
    render(
      <>
        <Badge variant="outline">Badge</Badge>
        <Tag variant="destructive">Needs review</Tag>
      </>,
    );

    expect(screen.getByText("Badge")).toHaveAttribute("data-slot", "badge");
    expect(screen.getByText("Badge")).toHaveAttribute("data-variant", "outline");

    const tag = screen.getByText("Needs review").closest("[data-slot='tag']");

    expect(tag).toHaveAttribute("data-slot", "tag");
    expect(tag).toHaveAttribute("data-variant", "destructive");
  });

  it("gives a Tag without a variant the secondary badge variant", () => {
    render(<Tag>Plain</Tag>);

    expect(screen.getByText("Plain").closest("[data-slot='tag']")).toHaveAttribute(
      "data-variant",
      "secondary",
    );
  });

  it("commits on Enter and on each configured separator, and only those", async () => {
    const user = userEvent.setup();

    const onCreateItem = vi.fn<(label: string) => TagItem>((label) => ({
      id: label.toLowerCase(),
      label,
    }));

    render(<ControlledTagSelector onCreateItem={onCreateItem} separators={[";"]} />);

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));

    const search = screen.getByRole("combobox", {
      name: "Search Project tags",
    });

    await user.type(search, "Indoor;Out,door{Enter}");

    expect(onCreateItem.mock.calls).toStrictEqual([["Indoor"], ["Out,door"]]);
  });

  it("reports a failed creation and keeps the draft for a retry", async () => {
    const user = userEvent.setup();
    const failure = new Error("Tag service unavailable");

    const onCreateItem = vi.fn<(label: string) => Promise<TagItem>>(async () => {
      throw failure;
    });

    const onCreateItemError = vi.fn<(error: TagCreationError) => void>();

    render(
      <ControlledTagSelector onCreateItem={onCreateItem} onCreateItemError={onCreateItemError} />,
    );

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));

    const search = screen.getByRole("combobox", {
      name: "Search Project tags",
    });

    await user.type(search, "Broken{Enter}");

    await waitFor(() => {
      expect(onCreateItemError).toHaveBeenCalledOnce();
    });

    expect(onCreateItemError.mock.calls[0]?.[0]).toBeInstanceOf(TagCreationError);
    expect(onCreateItemError.mock.calls[0]?.[0]).toMatchObject({
      cause: failure,
      label: "Broken",
    });
    expect(search).toHaveValue("Broken");
    expect(
      within(screen.getByRole("button", { name: /^Project tags\b/u })).queryByText("Broken"),
    ).not.toBeInTheDocument();
  });

  it("selects the pasted labels that were created when another fails", async () => {
    const user = userEvent.setup();
    const failure = new Error("Rejected label");

    const onCreateItem = vi.fn<(label: string) => Promise<TagItem>>(async (label) => {
      if (label === "Broken") {
        throw failure;
      }

      return { id: label.toLowerCase(), label };
    });

    const onCreateItemError = vi.fn<(error: TagCreationError) => void>();

    render(
      <ControlledTagSelector
        name="tags"
        onCreateItem={onCreateItem}
        onCreateItemError={onCreateItemError}
      />,
    );

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));
    await user.paste("Indoor, Broken");

    await waitFor(() => {
      expect(onCreateItemError).toHaveBeenCalledOnce();
    });

    expect(onCreateItemError.mock.calls[0]?.[0]).toBeInstanceOf(TagCreationError);
    expect(onCreateItemError.mock.calls[0]?.[0]).toMatchObject({
      cause: failure,
      label: "Broken",
    });
    expect(
      screen.getAllByDisplayValue(/indoor|broken/u).map((input) => input.getAttribute("value")),
    ).toStrictEqual(["indoor"]);
  });

  it("exports TagSelector as the public selector API without a TagsInput alias", () => {
    expect(publicApi.TagSelector).toBeDefined();
    expect("TagsInput" in publicApi).toBe(false);
  });

  it("renders selected TagItems in a ScrollFrame-backed trigger", () => {
    render(<ControlledTagSelector defaultValue={[getOption(0), getOption(1)]} />);

    const trigger = screen.getByRole("button", { name: /^Project tags\b/u });

    expect(trigger).toHaveAccessibleName("Project tags Accessible Command menu");
    expect(trigger).toHaveAttribute("data-slot", "tag-selector-trigger");
    expect(bySelectedScroll()).toHaveAttribute("data-slot", "scrollframe");
    expect(trigger).toHaveTextContent(/^Accessible Command menu$/u);
  });

  it("wraps selections without a scroll viewport and mounts the picker inside its host", async () => {
    const user = userEvent.setup();
    const host = document.createElement("div");
    document.body.append(host);

    render(
      <TagSelector
        aria-label="Expertise"
        onChange={() => {}}
        options={options}
        portalContainer={host}
        value={[getOption(0), getOption(1)]}
        wrap
      />,
      { container: host },
    );

    const trigger = screen.getByRole("button", { name: "Expertise Accessible Command menu" });

    expect(trigger.querySelector("[data-wrap]")).toHaveTextContent("Accessible Command menu");
    expect(trigger.querySelector('[data-slot="scrollframe"]')).toBeNull();

    await user.click(trigger);

    expect(within(host).getByRole("combobox")).toHaveFocus();
    expect(within(host).getByRole("listbox", { name: "Expertise" })).toHaveAttribute(
      "aria-multiselectable",
      "true",
    );

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(trigger).toHaveFocus();
    });
  });

  it("keeps search ready after a click and skips disabled options when navigating", async () => {
    const user = userEvent.setup();
    render(<ControlledTagSelector options={[getOption(0), getOption(5), getOption(1)]} />);
    const trigger = screen.getByRole("button", { name: /^Project tags/u });
    await user.click(trigger);

    const search = screen.getByRole("combobox");
    await user.type(search, "Acc");
    await user.click(screen.getByRole("option", { name: "Accessible" }));

    expect(search).toHaveFocus();
    expect(search).toHaveValue("");

    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");

    expect(trigger).toHaveTextContent("Accessible Command menu");

    await user.keyboard("{ArrowUp}{Enter}");

    expect(trigger).toHaveTextContent(/^Command menu$/u);

    await user.keyboard("{Backspace}");

    expect(trigger).toHaveTextContent("Select tags");
  });

  it("removes a selected tag from its remove mark without opening the popover", async () => {
    const user = userEvent.setup();

    const { container } = render(
      <ControlledTagSelector defaultValue={[getOption(0), getOption(1)]} />,
    );

    const trigger = screen.getByRole("button", { name: /^Project tags\b/u });

    const removeMarks = trigger.querySelectorAll('[data-slot="tag-selector-remove"]');

    // The trigger is a button, so each mark is a hidden span, not a nested button.
    expect(
      [...removeMarks].map((mark) => [mark.tagName, mark.getAttribute("aria-hidden")]),
    ).toStrictEqual([
      ["SPAN", "true"],
      ["SPAN", "true"],
    ]);

    const [firstMark] = removeMarks;

    if (firstMark === undefined) {
      throw new Error("expected a remove mark");
    }

    await user.click(firstMark);

    expect(trigger).toHaveAccessibleName("Project tags Command menu");
    expect(trigger).toHaveTextContent(/^Command menu$/u);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(
      container.ownerDocument.querySelector('[data-slot="tag-selector-list"]'),
    ).not.toBeInTheDocument();
  });

  it("shows a decorative dropdown chevron and no remove marks while disabled", () => {
    render(
      <TagSelector
        aria-label="Locked tags"
        disabled
        onChange={vi.fn<(items: TagItem[]) => void>()}
        options={options}
        value={[getOption(0)]}
      />,
    );

    const trigger = screen.getByRole("button", {
      name: "Locked tags Accessible",
    });

    expect(trigger.querySelector(".patternmode-tag-selector__chevron")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(trigger.querySelector('[data-slot="tag-selector-remove"]')).toBeNull();
  });

  it("opens popover content as a plain combobox container", async () => {
    const user = userEvent.setup();

    const { container } = render(
      <ControlledTagSelector defaultValue={[getOption(0), getOption(1)]} />,
    );

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));

    expect(
      container.ownerDocument.querySelector('[data-slot="tag-selector-list"]'),
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Search Project tags" })).toBeInTheDocument();

    // Base UI's Popover popup defaults to role="dialog"; the combobox pattern
    // requires it stripped so the popup is a plain container.
    const content = container.ownerDocument.querySelector('[data-slot="tag-selector-content"]');

    expect(content).not.toBeNull();
    expect(content).not.toHaveAttribute("role", "dialog");
  });

  it("keeps selected options visible and toggles them by id", async () => {
    const user = userEvent.setup();

    render(<ControlledTagSelector defaultValue={[getOption(0)]} />);

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));

    const selectedOption = screen.getByRole("option", { name: "Accessible" });

    expect(selectedOption).toHaveAttribute("aria-selected", "true");

    await user.click(selectedOption);

    expect(
      within(screen.getByRole("button", { name: /^Project tags\b/u })).queryByText("Accessible"),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("option", { name: "Command menu" }));

    expect(
      within(screen.getByRole("button", { name: /^Project tags\b/u })).getByText("Command menu"),
    ).toBeInTheDocument();
  });

  it("creates items through the create option after matching options", async () => {
    const user = userEvent.setup();

    const onCreateItem = vi.fn<(label: string) => TagItem>((label) => ({
      id: label.toLowerCase().replaceAll(/\s+/gu, "-"),
      label,
    }));

    render(<ControlledTagSelector onCreateItem={onCreateItem} />);

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));
    await user.type(screen.getByRole("combobox", { name: "Search Project tags" }), "a");

    const optionTexts = screen
      .getAllByRole("option")
      .map((option) => option.textContent?.replaceAll(/\s+/gu, " ").trim());

    expect(optionTexts.at(-1)).toBe('Create "a"');

    await user.click(screen.getByRole("option", { name: 'Create "a"' }));

    expect(onCreateItem).toHaveBeenCalledWith("a");
    expect(
      within(screen.getByRole("button", { name: /^Project tags\b/u })).getByText("a"),
    ).toBeInTheDocument();
  });

  it("resolves exact draft matches to existing options and leaves ambiguous labels explicit", async () => {
    const user = userEvent.setup();

    const onCreateItem = vi.fn<(label: string) => TagItem>((label) => ({
      id: `new-${label}`,
      label,
    }));

    render(<ControlledTagSelector onCreateItem={onCreateItem} />);

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));

    const search = screen.getByRole("combobox", {
      name: "Search Project tags",
    });

    await user.type(search, "Accessible{Enter}");

    expect(onCreateItem).not.toHaveBeenCalled();
    expect(
      within(screen.getByRole("button", { name: /^Project tags\b/u })).getByText("Accessible"),
    ).toBeInTheDocument();

    await user.clear(search);
    await user.type(search, "Duplicate{Enter}");

    expect(onCreateItem).not.toHaveBeenCalled();
    expect(
      within(screen.getByRole("button", { name: /^Project tags\b/u })).queryByText("Duplicate"),
    ).not.toBeInTheDocument();
  });

  it("creates multiple pasted labels through onCreateItem and serializes selected ids", async () => {
    const user = userEvent.setup();

    const onCreateItem = vi.fn<(label: string) => TagItem>((label) => ({
      id: label.toLowerCase(),
      label,
    }));

    render(
      <ControlledTagSelector
        defaultValue={[getOption(0)]}
        name="tags"
        onCreateItem={onCreateItem}
      />,
    );

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));
    await user.paste("Indoor, Outdoor");

    expect(onCreateItem).toHaveBeenCalledTimes(2);
    expect(screen.getAllByDisplayValue(/accessible|indoor|outdoor/u)).toHaveLength(3);
  });

  it("supports controlled search, custom filtering, and custom renderers", async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn<(query: string) => void>();

    render(
      <TagSelector
        aria-label="Project tags"
        filterOption={(item, query) => item.id.startsWith(query)}
        onChange={() => {}}
        onSearchChange={onSearchChange}
        options={options}
        renderOption={({ item, optionProps }) => (
          <button type="button" {...optionProps}>
            Custom option {item.label}
          </button>
        )}
        renderTag={({ item }) => (
          <span>
            Custom tag {item.label}
            <span>Remove custom {item.label}</span>
          </span>
        )}
        searchValue="key"
        value={[getOption(1)]}
      />,
    );

    expect(screen.getByText("Custom tag Command menu")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));

    expect(screen.getByText("Custom option Keyboard first")).toBeInTheDocument();
    expect(screen.queryByText("Custom option Accessible")).not.toBeInTheDocument();

    await user.type(screen.getByRole("combobox", { name: "Search Project tags" }), "s");

    expect(onSearchChange).toHaveBeenCalledWith("keys");
  });

  it("keeps disabled options visible but unavailable", async () => {
    const user = userEvent.setup();

    render(<ControlledTagSelector />);

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));
    await user.type(screen.getByRole("combobox", { name: "Search Project tags" }), "locked");

    expect(screen.getByRole("option", { name: "Locked" })).toBeDisabled();
  });

  it("supports TagSelector parts for composable layouts", async () => {
    const user = userEvent.setup();

    render(<ComposableTags />);

    expect(screen.getByRole("button", { name: "Project tags Pick tags" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));
    await user.keyboard("{ArrowDown}");

    const activeOption = screen.getByRole("option", { name: "Accessible" });

    expect(activeOption).toHaveAttribute("data-active", "true");
    expect(screen.getByRole("combobox", { name: "Search Project tags" })).toHaveAttribute(
      "aria-activedescendant",
      activeOption.id,
    );

    await user.click(activeOption);

    expect(
      within(screen.getByRole("button", { name: /^Project tags\b/u })).getByText("Accessible"),
    ).toBeInTheDocument();
  });

  it("announces the option list as a listbox controlled by a combobox search", async () => {
    const user = userEvent.setup();

    render(<ControlledTagSelector />);

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));

    const listbox = screen.getByRole("listbox");

    expect(listbox).toHaveAttribute("data-slot", "tag-selector-list");

    const search = screen.getByRole("combobox", {
      name: "Search Project tags",
    });

    expect(search).toHaveAttribute("aria-expanded", "true");
    expect(search).toHaveAttribute("aria-controls", listbox.id);

    const listedOptions = within(listbox).getAllByRole("option");

    expect(listedOptions.length).toBeGreaterThan(0);
    expect(listedOptions[0]).toHaveAttribute("aria-selected", "false");
  });

  it("lets consumer-provided TagSelector.List children replace the generated options", async () => {
    const user = userEvent.setup();

    render(<ComposableTags visible={[getOption(2)]} />);

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));

    const consumerOption = screen.getByRole("option", {
      name: "Keyboard first",
    });

    expect(consumerOption).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Accessible" })).not.toBeInTheDocument();

    const listbox = screen.getByRole("listbox");

    expect(consumerOption).toHaveAttribute("id", `${listbox.id}-option-keyboard`);
  });

  it("keeps selections made while an async onCreateItem is resolving", async () => {
    const user = userEvent.setup();
    const resolvers: (() => void)[] = [];

    const onCreateItem = vi.fn<(label: string) => Promise<TagItem>>(
      async (label) =>
        // Keep creation in flight while the user selects another option.
        await new Promise<TagItem>((resolve) => {
          resolvers.push(() => {
            resolve({ id: label.toLowerCase(), label });
          });
        }),
    );

    render(<ControlledTagSelector onCreateItem={onCreateItem} />);

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));
    await user.paste("Indoor, Outdoor");

    expect(onCreateItem).toHaveBeenCalledTimes(2);

    await user.click(screen.getByRole("option", { name: "Accessible" }));
    const trigger = screen.getByRole("button", { name: /^Project tags\b/u });

    expect(within(trigger).getByText("Accessible")).toBeInTheDocument();

    for (const resolveCreate of resolvers) {
      resolveCreate();
    }

    const indoor = await within(trigger).findByText("Indoor");

    expect(indoor).toBeInTheDocument();
    expect(within(trigger).getByText("Outdoor")).toBeInTheDocument();
    expect(within(trigger).getByText("Accessible")).toBeInTheDocument();
  });

  it("dedupes pasted duplicate labels before creating items", async () => {
    const user = userEvent.setup();
    let createdCount = 0;

    const onCreateItem = vi.fn<(label: string) => TagItem>((label) => {
      createdCount += 1;

      return { id: `created-${createdCount}`, label };
    });

    render(<ControlledTagSelector name="tags" onCreateItem={onCreateItem} />);

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));
    await user.paste("Indoor, indoor, INDOOR, Outdoor");

    expect(onCreateItem).toHaveBeenCalledTimes(2);
    expect(onCreateItem).toHaveBeenCalledWith("Indoor");
    expect(onCreateItem).toHaveBeenCalledWith("Outdoor");
    expect(screen.getAllByDisplayValue(/created-/u)).toHaveLength(2);
  });

  it("ignores Enter and separator commits during IME composition", async () => {
    const user = userEvent.setup();

    const onCreateItem = vi.fn<(label: string) => TagItem>((label) => ({
      id: label.toLowerCase(),
      label,
    }));

    render(<ControlledTagSelector onCreateItem={onCreateItem} />);

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));

    const search = screen.getByRole("combobox", {
      name: "Search Project tags",
    });

    await user.type(search, "kanji");

    fireEvent.keyDown(search, { isComposing: true, key: "Enter" });
    fireEvent.keyDown(search, { isComposing: true, key: "," });

    expect(onCreateItem).not.toHaveBeenCalled();

    fireEvent.keyDown(search, { key: "Enter" });
    await waitFor(() => {
      expect(onCreateItem).toHaveBeenCalledWith("kanji");
    });
  });

  it("scrolls the active option into view during keyboard navigation", async () => {
    const user = userEvent.setup();

    render(<ControlledTagSelector />);

    await user.click(screen.getByRole("button", { name: /^Project tags\b/u }));

    const firstOption = screen.getByRole("option", { name: "Accessible" });
    const scrollIntoView = vi.fn<(options?: ScrollIntoViewOptions) => void>();
    firstOption.scrollIntoView = scrollIntoView;

    await user.keyboard("{ArrowDown}");

    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
  });
});
