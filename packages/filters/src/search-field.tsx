"use client";

import { Search } from "lucide-react";
import { useRef, useState } from "react";

import { useDebouncedDraft } from "./use-debounced-draft";
import { usePageKey } from "./use-page-key";
import type { ShortcutScope } from "./use-page-key";

export interface SearchFieldProps {
  className?: string;
  delayMs?: number;
  /** Names the field for assistive tech: "Search products". */
  label: string;
  onSearch: (value: string) => void;
  placeholder: string;
  /** Optional container scope so multiple search bars on one page do not collide. */
  scopeRef?: ShortcutScope;
  /** Enable the global `/` shortcut to focus this field. Defaults to true. */
  shortcut?: boolean;
  value: string;
}

const trimText = (text: string): string => text.trim();

/**
 * A list's search field. It keeps its own text while typing and hands it on
 * after a pause, so URL or server queries update once per search, not per key.
 * Press "/" outside a field to focus search in the active scope.
 */
export const SearchField = ({
  className,
  delayMs = 250,
  label,
  onSearch,
  placeholder,
  scopeRef,
  shortcut = true,
  value,
}: SearchFieldProps) => {
  const input = useRef<HTMLInputElement>(null);
  const [composing, setComposing] = useState(false);

  const {
    draft: text,
    flush,
    setDraft: setText,
  } = useDebouncedDraft({
    delayMs,
    normalize: trimText,
    onCommit: onSearch,
    paused: composing,
    value,
  });

  usePageKey(
    "/",
    () => {
      input.current?.focus();
    },
    shortcut,
    scopeRef,
  );

  return (
    <label className={`patternmode-search-field ${className ?? ""}`.trimEnd()}>
      <Search aria-hidden="true" className="patternmode-search-field__icon" />
      <span className="patternmode-filters-sr-only">{label}</span>
      <input
        aria-keyshortcuts={shortcut ? "/" : undefined}
        className="patternmode-search-field__input"
        enterKeyHint="search"
        onChange={(event) => {
          setText(event.target.value);
        }}
        onCompositionEnd={() => {
          setComposing(false);
        }}
        onCompositionStart={() => {
          setComposing(true);
        }}
        onKeyDown={(event) => {
          const isComposing = event.nativeEvent.isComposing || composing;

          if (isComposing) {
            return;
          }

          if (event.key === "Enter") {
            flush();
          }

          if (event.key === "Escape") {
            event.currentTarget.blur();
          }
        }}
        placeholder={placeholder}
        ref={input}
        type="search"
        value={text}
      />
      {shortcut ? (
        <kbd aria-hidden="true" className="patternmode-filters-kbd patternmode-search-field__kbd">
          /
        </kbd>
      ) : null}
    </label>
  );
};
