"use client";

import { Popover } from "@base-ui/react/popover";
import { useRender } from "@base-ui/react/use-render";
import { ScrollFrame } from "@patternmode/scrollframe";
import { joinClassNames } from "@patternmode/system";
import { useEffect, useLayoutEffect } from "react";
import type {
  ClipboardEvent,
  HTMLAttributes,
  KeyboardEvent,
  MouseEvent,
  ReactElement,
  ReactNode,
} from "react";

import { useTagSelectorContext } from "./tag-selector-context";
import type { CommandOption, TagSelectorContextValue } from "./tag-selector-context";
import { TagSelectorRoot } from "./tag-selector-root";
import { isCommitKey, splitPastedTags, toItemOption } from "./tag-selector-utils";
import type {
  BadgeProps,
  BadgeVariant,
  TagItem,
  TagOptionRenderProps,
  TagProps,
  TagSelectorContentProps,
  TagSelectorEmptyProps,
  TagSelectorListProps,
  TagSelectorProps,
  TagSelectorSearchProps,
  TagSelectorTriggerProps,
} from "./types";

const DEFAULT_BADGE_VARIANT = "default" satisfies BadgeVariant;
const DEFAULT_TAG_VARIANT = "secondary" satisfies BadgeVariant;

export const Badge = (props: BadgeProps): ReactElement => {
  const { render, className, variant = DEFAULT_BADGE_VARIANT, ...badgeProps } = props;

  return useRender({
    defaultTagName: "span",
    props: {
      // Defaults first so consumer props (e.g. Tag's `data-slot="tag"`) win,
      // matching the previous `{...badgeProps}`-last spread order.
      "data-slot": "badge",
      "data-variant": variant,
      ...badgeProps,
      className: joinClassNames("patternmode-badge", className),
    },
    render,
  });
};

export const Tag = (props: TagProps): ReactElement => {
  const {
    children,
    className,
    disabled = false,
    icon: Icon,
    onRemove,
    removeLabel,
    selected = false,
    size = "base",
    variant = DEFAULT_TAG_VARIANT,
    ...tagProps
  } = props;

  const handleRemove = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onRemove?.();
  };

  return (
    <Badge
      {...tagProps}
      className={joinClassNames("patternmode-tag", className)}
      data-disabled={disabled ? "true" : undefined}
      data-selected={selected ? "true" : undefined}
      data-size={size}
      data-slot="tag"
      variant={variant}
    >
      {Icon === undefined ? null : (
        <span aria-hidden="true" className="patternmode-tag__icon">
          <Icon focusable="false" />
        </span>
      )}
      <span className="patternmode-tag__label">{children}</span>
      {onRemove === undefined ? null : (
        <button
          aria-label={removeLabel ?? "Remove tag"}
          className="patternmode-tag__remove"
          disabled={disabled}
          onClick={handleRemove}
          type="button"
        >
          <svg aria-hidden="true" fill="none" viewBox="0 0 20 20">
            <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
          </svg>
        </button>
      )}
    </Badge>
  );
};

/**
 * A selected tag inside the trigger, drawn like a small `Tag` with a remove
 * mark.
 *
 * The trigger is a `<button>`, and a button may not contain another one, so
 * the mark is a plain `<span>` that handles pointer clicks. It is hidden from
 * assistive technology and skipped by Tab: keyboard and screen reader users
 * remove a tag by toggling its option in the list, or with Backspace in an
 * empty search.
 */
const SelectedTagChip = ({
  disabled,
  item,
  onRemove,
}: {
  disabled: boolean;
  item: TagItem;
  onRemove: () => void;
}) => {
  const handleRemove = (event: MouseEvent<HTMLSpanElement>) => {
    // Keep the click from reaching the trigger, which would open the popover.
    event.preventDefault();
    event.stopPropagation();
    onRemove();
  };

  return (
    <Badge
      className="patternmode-tag"
      data-disabled={disabled ? "true" : undefined}
      data-size="sm"
      data-slot="tag"
      variant={item.variant ?? DEFAULT_TAG_VARIANT}
    >
      <span className="patternmode-tag__label">{item.label}</span>
      {disabled ? null : (
        <span
          aria-hidden="true"
          className="patternmode-tag__remove patternmode-tag-selector__remove"
          data-slot="tag-selector-remove"
          onClick={handleRemove}
          title={`Remove ${item.label}`}
        >
          <svg aria-hidden="true" fill="none" viewBox="0 0 20 20">
            <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
          </svg>
        </span>
      )}
    </Badge>
  );
};

const TagSelection = ({ children, wrap }: { children: ReactNode; wrap: boolean }) =>
  wrap ? (
    <span className="patternmode-tag-selector__scroll-content" data-wrap="true">
      {children}
    </span>
  ) : (
    <ScrollFrame
      axes="horizontal"
      className="patternmode-tag-selector__scroll"
      contentClassName="patternmode-tag-selector__scroll-content"
      controls={false}
      fades="end"
      scrollbars="hidden"
    >
      {children}
    </ScrollFrame>
  );

const TagSelectorTrigger = ({
  className,
  placeholder,
  ref,
  wrap = false,
  ...triggerProps
}: TagSelectorTriggerProps) => {
  const context = useTagSelectorContext();
  const emptyLabel = placeholder ?? context.placeholder;

  const selection =
    context.value.length > 0 ? context.value.map((item) => item.label).join(" ") : emptyLabel;

  return (
    <Popover.Trigger
      disabled={context.disabled}
      render={
        <button
          {...triggerProps}
          aria-controls={context.open ? context.listboxId : undefined}
          aria-expanded={context.open}
          aria-haspopup="listbox"
          aria-label={
            context.ariaLabel === undefined ? selection : `${context.ariaLabel} ${selection}`
          }
          className={joinClassNames("patternmode-tag-selector__trigger", className)}
          data-slot="tag-selector-trigger"
          ref={ref}
          type="button"
        />
      }
    >
      <TagSelection wrap={wrap}>
        {context.value.length > 0 ? (
          context.value.map((item, index) => {
            const removeProps: HTMLAttributes<HTMLSpanElement> = {
              "aria-hidden": true,
              onClick: (event: MouseEvent<HTMLSpanElement>) => {
                event.preventDefault();
                event.stopPropagation();

                if (!context.disabled) {
                  context.removeItem(item);
                }
              },
              title: `Remove ${item.label}`,
            };

            return (
              <span className="patternmode-tag-selector__selected-item" key={item.id}>
                {/* A flex gap alone joins adjacent labels in the button's text. */}
                {index > 0 && " "}
                {context.renderTag ? (
                  context.renderTag({
                    disabled: context.disabled,
                    item,
                    removeProps,
                    selected: true,
                  })
                ) : (
                  <SelectedTagChip
                    disabled={context.disabled}
                    item={item}
                    onRemove={() => {
                      context.removeItem(item);
                    }}
                  />
                )}
              </span>
            );
          })
        ) : (
          <span className="patternmode-tag-selector__placeholder">{emptyLabel}</span>
        )}
      </TagSelection>
      <span aria-hidden="true" className="patternmode-tag-selector__chevron">
        <svg fill="none" viewBox="0 0 16 16">
          <path d="M4.5 6.25 8 9.75l3.5-3.5" />
        </svg>
      </span>
    </Popover.Trigger>
  );
};

const TagSelectorContent = ({
  align = "start",
  className,
  portalContainer,
  ref,
  sideOffset = 6,
  ...contentProps
}: TagSelectorContentProps) => (
  <Popover.Portal container={portalContainer}>
    <Popover.Positioner
      align={align}
      className="patternmode-tag-selector__positioner"
      positionMethod="fixed"
      sideOffset={sideOffset}
    >
      <Popover.Popup
        {...contentProps}
        className={joinClassNames("patternmode-tag-selector__content", className)}
        data-slot="tag-selector-content"
        ref={ref}
        // Base UI's Popup defaults to role="dialog"; passing role={undefined}
        // strips it (Base UI's prop merge honours the explicit undefined) so the
        // hand-built combobox/listbox pattern inside isn't wrapped in a dialog.
        role={undefined}
      />
    </Popover.Positioner>
  </Popover.Portal>
);

const TagSelectorSearch = ({
  "aria-label": ariaLabel,
  className,
  onKeyDown,
  onPaste,
  ref,
  ...searchProps
}: TagSelectorSearchProps) => {
  const context = useTagSelectorContext();

  const searchLabel =
    ariaLabel ??
    (context.ariaLabel !== undefined && context.ariaLabel !== ""
      ? `Search ${context.ariaLabel}`
      : "Search tags");

  const handleKeyDownAsync = async (event: KeyboardEvent<HTMLInputElement>): Promise<void> => {
    onKeyDown?.(event);

    if (event.defaultPrevented) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      context.moveActiveOption("next");

      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      context.moveActiveOption("previous");

      return;
    }

    if (event.nativeEvent.isComposing && isCommitKey(event.key, context.separators)) {
      return;
    }

    if (event.key === "Enter" && context.selectActiveOption()) {
      event.preventDefault();

      return;
    }

    if (isCommitKey(event.key, context.separators)) {
      event.preventDefault();
      await context.resolveDraft(context.query);

      return;
    }

    if (event.key === "Backspace" && context.query === "" && context.value.length > 0) {
      event.preventDefault();
      const lastItem = context.value.at(-1);

      if (lastItem !== undefined) {
        context.removeItem(lastItem);
      }
    }
  };

  const handlePasteAsync = async (event: ClipboardEvent<HTMLInputElement>): Promise<void> => {
    onPaste?.(event);

    if (event.defaultPrevented) {
      return;
    }

    const pastedTags = splitPastedTags(event.clipboardData.getData("text"), context.separators);

    if (pastedTags.length <= 1) {
      return;
    }

    event.preventDefault();
    await context.resolveDrafts(pastedTags);
  };

  // Only a failed creation without `onCreateItemError` rejects, and that
  // rejection is meant to surface as unhandled.
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    void handleKeyDownAsync(event);
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    void handlePasteAsync(event);
  };

  return (
    <input
      {...searchProps}
      aria-activedescendant={context.activeOptionId ?? undefined}
      aria-autocomplete="list"
      aria-controls={context.listboxId}
      aria-expanded={context.open}
      aria-label={searchLabel}
      // The search mounts only while the popup is open; focus it synchronously on mount.
      autoFocus
      className={joinClassNames("patternmode-tag-selector__search", className)}
      disabled={context.disabled}
      id={context.inputId}
      onChange={(event) => {
        context.onSearchInput(event.target.value);
      }}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      ref={ref}
      role="combobox"
      type="text"
      value={context.query}
    />
  );
};

const TagSelectorRenderedOption = ({
  active,
  disabled,
  item,
  optionProps,
  renderOption: render,
  selected,
}: {
  active: boolean;
  disabled: boolean;
  item: TagItem;
  optionProps: TagOptionRenderProps["optionProps"];
  renderOption: NonNullable<TagSelectorContextValue["renderOption"]>;
  selected: boolean;
}) => (
  <>
    {render({
      active,
      disabled,
      item,
      optionProps,
      selected,
    })}
  </>
);

/** One row of the listbox: a Tag Item to toggle, or the offer to create the draft. */
const TagSelectorCommandOption = ({ option }: { option: CommandOption }) => {
  const context = useTagSelectorContext();
  const isCreate = option.type === "create";
  const optionItem = isCreate ? undefined : option.item;

  const selected =
    optionItem === undefined
      ? false
      : context.value.some((selectedItem) => selectedItem.id === optionItem.id);

  const disabled = context.disabled || (selected ? false : optionItem?.disabled === true);

  const active = context.activeOptionId === option.id;

  const optionProps = {
    "aria-disabled": disabled || undefined,
    "aria-selected": selected,
    className: "patternmode-tag-selector__option",
    "data-active": active ? "true" : undefined,
    "data-slot": "tag-selector-option",
    disabled,
    id: option.id,
    onClick: () => {
      // Only a failed creation without `onCreateItemError` rejects, and that
      // rejection is meant to surface as unhandled.
      void context.selectCommandOption(option);
    },
    // Keep focus on the combobox for the next keystroke. Pointer-down
    // cancellation would also prevent touch scrolling of the list.
    onMouseDown: (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
    },
    role: "option",
    tabIndex: -1,
  };

  let optionIcon: ReactNode = null;

  if (isCreate) {
    optionIcon = (
      <svg aria-hidden="true" fill="none" viewBox="0 0 20 20">
        <path d="M10 4.5v11M4.5 10h11" />
      </svg>
    );
  } else if (selected) {
    optionIcon = (
      <svg aria-hidden="true" fill="none" viewBox="0 0 20 20">
        <path d="M4.5 10.5l3.25 3.25 7.75-8" />
      </svg>
    );
  }

  if (optionItem !== undefined && context.renderOption !== undefined) {
    return (
      <TagSelectorRenderedOption
        active={active}
        disabled={disabled}
        item={optionItem}
        optionProps={{ ...optionProps, type: "button" }}
        renderOption={context.renderOption}
        selected={selected}
      />
    );
  }

  return (
    <button type="button" {...optionProps}>
      <span aria-hidden="true" className="patternmode-tag-selector__option-icon">
        {optionIcon}
      </span>
      <span className="patternmode-tag-selector__option-label">{option.label}</span>
    </button>
  );
};

/** A listbox option for one Tag Item, for composing `TagSelector.List` by hand. */
const TagSelectorOption = ({ item }: { item: TagItem }) => {
  const context = useTagSelectorContext();

  return <TagSelectorCommandOption option={toItemOption(item, context.listboxId)} />;
};

const TagSelectorEmpty = ({ className, ref, ...emptyProps }: TagSelectorEmptyProps) => (
  <div
    {...emptyProps}
    className={joinClassNames("patternmode-tag-selector__empty", className)}
    data-slot="tag-selector-empty"
    ref={ref}
  />
);

const TagSelectorList = ({ children, className, ref, ...listProps }: TagSelectorListProps) => {
  const context = useTagSelectorContext();
  const { activeOptionId, setActiveOptionId } = context;

  // Drop a highlight whose option is no longer rendered (options or search changed).
  useLayoutEffect(() => {
    if (
      activeOptionId !== null &&
      document.querySelector(`#${CSS.escape(activeOptionId)}`) === null
    ) {
      setActiveOptionId(null);
    }
  });

  useEffect(() => {
    if (activeOptionId === null) {
      return;
    }

    document.querySelector(`#${CSS.escape(activeOptionId)}`)?.scrollIntoView({ block: "nearest" });
  }, [activeOptionId]);

  const generatedChildren =
    context.commandOptions.length > 0 ? (
      context.commandOptions.map((option) => (
        <TagSelectorCommandOption key={option.id} option={option} />
      ))
    ) : (
      <TagSelectorEmpty>{context.emptyMessage}</TagSelectorEmpty>
    );

  return (
    <div
      aria-label={context.ariaLabel ?? "Tags"}
      aria-multiselectable="true"
      {...listProps}
      className={joinClassNames("patternmode-tag-selector__list", className)}
      data-slot="tag-selector-list"
      id={context.listboxId}
      ref={ref}
      // eslint-disable-next-line jsx-a11y/prefer-tag-over-role, react-doctor/prefer-tag-over-role -- datalist/select cannot host interactive custom option buttons; this is a composite combobox listbox.
      role="listbox"
    >
      {children ?? generatedChildren}
    </div>
  );
};

const TagSelectorBase = (props: TagSelectorProps): ReactElement => {
  const {
    children,
    contentClassName,
    emptyMessage = "No tags found.",
    placeholder = "Select tags",
    portalContainer,
    searchPlaceholder,
    triggerClassName,
    wrap = false,
    ...rootProps
  } = props;

  return (
    <TagSelectorRoot {...rootProps} emptyMessage={emptyMessage} placeholder={placeholder}>
      {children ?? (
        <>
          <TagSelectorTrigger className={triggerClassName} placeholder={placeholder} wrap={wrap} />
          <TagSelectorContent className={contentClassName} portalContainer={portalContainer}>
            <TagSelectorSearch placeholder={searchPlaceholder} />
            <TagSelectorList />
          </TagSelectorContent>
        </>
      )}
    </TagSelectorRoot>
  );
};

const TagSelector = Object.assign(TagSelectorBase, {
  Content: TagSelectorContent,
  Empty: TagSelectorEmpty,
  List: TagSelectorList,
  Option: TagSelectorOption,
  Root: TagSelectorRoot,
  Search: TagSelectorSearch,
  Trigger: TagSelectorTrigger,
});

export { TagSelector };
