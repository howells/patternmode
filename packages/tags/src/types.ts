import type { Popover } from "@base-ui/react/popover";
import type { useRender } from "@base-ui/react/use-render";
import type {
  ButtonHTMLAttributes,
  ComponentProps,
  ComponentPropsWithRef,
  ComponentType,
  HTMLAttributes,
  ReactNode,
  SVGProps,
} from "react";

import type { TagCreationError } from "./tag-creation-error";

export type BadgeVariant = "default" | "secondary" | "destructive" | "outline" | "ghost" | "link";

/** Shadcn-compatible badge wrapper used by Tag and TagSelector. */
export interface BadgeProps extends ComponentProps<"span"> {
  /**
   * Render the badge styling through a provided element (Base UI render prop)
   * instead of the default `<span>`.
   */
  render?: useRender.RenderProp;
  /**
   * Shadcn-compatible badge variant.
   *
   * Default `"default"`.
   */
  variant?: BadgeVariant;
}

export type TagSize = "sm" | "base" | "lg";

type TagIcon = ComponentType<SVGProps<SVGSVGElement>>;

/** Props for a single visual tag, optionally removable or selectable. */
export interface TagProps extends Omit<BadgeProps, "render" | "color"> {
  children: ReactNode;
  disabled?: boolean;
  icon?: TagIcon;
  /** Renders a remove affordance and calls this after stopping event propagation. */
  onRemove?: () => void;
  removeLabel?: string;
  /**
   * Adds a selected treatment without changing semantics.
   *
   * Default `false`.
   */
  selected?: boolean;
  /**
   * Tag size.
   *
   * Default `"base"`.
   */
  size?: TagSize;
}

/** Minimum item shape used by TagSelector. Extend it with app-specific fields. */
export interface TagItem {
  disabled?: boolean;
  id: string;
  label: string;
  variant?: BadgeVariant;
}

/** Render props for selected tags inside the trigger. */
export interface TagRenderProps<TItem extends TagItem = TagItem> {
  disabled: boolean;
  item: TItem;
  /**
   * Props for a non-button remove mark (`<span>`) inside the `<button>` trigger;
   * spread them onto a non-interactive element so you do not nest buttons.
   */
  removeProps: HTMLAttributes<HTMLSpanElement>;
  selected: true;
}

/** Render props for selectable options inside the popover listbox. */
export interface TagOptionRenderProps<TItem extends TagItem = TagItem> {
  active: boolean;
  disabled: boolean;
  item: TItem;
  /** Props for the option button; spread them onto your custom option root. */
  optionProps: ButtonHTMLAttributes<HTMLButtonElement>;
  selected: boolean;
}

/** Controlled TagSelector root props shared by the component and compound API. */
export interface TagSelectorRootProps<TItem extends TagItem = TagItem> extends Omit<
  ComponentPropsWithRef<"div">,
  "children" | "onChange"
> {
  "aria-label"?: string;
  children?: ReactNode;
  disabled?: boolean;
  emptyMessage?: ReactNode;
  /** Filters available options as the search query changes. */
  filterOption?: (item: TItem, query: string) => boolean;
  /** When set, selected items render hidden inputs using `serializeItem`. */
  name?: string;
  /** Receives the complete selected item list whenever selection changes. */
  onChange: (items: TItem[]) => void;
  /**
   * Creates an item from a normalized draft label entered or pasted by the
   * user. Throw or reject to decline: nothing is selected for that label and
   * the failure goes to `onCreateItemError`.
   */
  onCreateItem?: (label: string) => Promise<TItem> | TItem;
  /**
   * Receives a `TagCreationError` (with the `label` and the original error as
   * `cause`) for each label `onCreateItem` failed to create. Labels that were
   * created are still selected, and the search keeps an Enter-committed draft
   * so it can be retried. Without this handler the error is rethrown as an
   * unhandled rejection.
   */
  onCreateItemError?: (error: TagCreationError) => void;
  /** Called for search input changes, including internal uncontrolled changes. */
  onSearchChange?: (query: string) => void;
  options: readonly TItem[];
  placeholder?: string;
  renderOption?: (props: TagOptionRenderProps<TItem>) => ReactNode;
  renderTag?: (props: TagRenderProps<TItem>) => ReactNode;
  /** Controlled search query. Omit to let TagSelector manage search internally. */
  searchValue?: string;
  /**
   * Keys that commit the current search draft in addition to Enter, which
   * always commits.
   *
   * Default `[","]`.
   */
  separators?: readonly string[];
  /** Converts selected items to hidden input values when `name` is set. */
  serializeItem?: (item: TItem) => string;
  /** Controlled selected items. */
  value: readonly TItem[];
}

/** Convenience TagSelector props for the bundled trigger/content/search/list composition. */
export interface TagSelectorProps<
  TItem extends TagItem = TagItem,
> extends TagSelectorRootProps<TItem> {
  contentClassName?: string;
  portalContainer?: TagSelectorContentProps["portalContainer"];
  searchPlaceholder?: string;
  triggerClassName?: string;
  wrap?: boolean;
}

export interface TagSelectorTriggerProps extends ComponentPropsWithRef<"button"> {
  /** Placeholder shown when no tags are selected. */
  placeholder?: string;
  /** Wrap selected tags onto new rows. The default is a horizontally scrolling row. */
  wrap?: boolean;
}

export interface TagSelectorContentProps extends ComponentPropsWithRef<"div"> {
  /**
   * Popover alignment relative to the trigger.
   *
   * Default `"start"`.
   */
  align?: "center" | "end" | "start";
  /** Mount the popup inside this element or ref, for example a modal dialog. */
  portalContainer?: Popover.Portal.Props["container"];
  /**
   * Popover offset from the trigger in pixels.
   *
   * Default `6`.
   */
  sideOffset?: number;
}

export type TagSelectorSearchProps = Omit<ComponentPropsWithRef<"input">, "children" | "onChange">;

export interface TagSelectorListProps extends ComponentPropsWithRef<"div"> {
  children?: ReactNode;
}

export interface TagSelectorEmptyProps extends ComponentPropsWithRef<"div"> {
  children?: ReactNode;
}
