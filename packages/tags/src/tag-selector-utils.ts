import type { CommandOption } from "./tag-selector-context";
import type { TagItem } from "./types";

export const DEFAULT_SEPARATORS = [","] as const;
export const NO_ACTIVE_OPTION = -1;

export const normalizeTag = (value: string): string => value.trim().replaceAll(/\s+/gu, " ");

export const normalizeComparable = (value: string): string =>
  normalizeTag(value).toLocaleLowerCase();

const escapeRegExp = (value: string): string =>
  value.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);

export const splitPastedTags = (
  value: string,
  separators: readonly string[] = DEFAULT_SEPARATORS,
): string[] => {
  const tokens = [...separators.filter((separator) => separator !== ""), "\n", "\r", "\t"].map(
    (separator) => escapeRegExp(separator),
  );

  const pattern = new RegExp(`(?:${tokens.join("|")})+`, "u");

  return value.split(pattern).flatMap((part) => {
    const tag = normalizeTag(part);

    return tag === "" ? [] : [tag];
  });
};

/** Drops empty drafts and drafts whose normalized comparable label already appeared. */
export const dedupeDrafts = (drafts: readonly string[]): string[] => {
  const seen = new Set<string>();

  return drafts.filter((draft) => {
    const comparableDraft = normalizeComparable(draft);

    if (comparableDraft === "" || seen.has(comparableDraft)) {
      return false;
    }

    seen.add(comparableDraft);

    return true;
  });
};

/** True when a key commits the current search draft: Enter always does, plus each configured separator. */
export const isCommitKey = (key: string, separators: readonly string[]): boolean =>
  key === "Enter" || separators.includes(key);

export const defaultFilterOption = (item: TagItem, query: string): boolean =>
  item.label.toLocaleLowerCase().includes(query.toLocaleLowerCase());

export const getNextIndex = (currentIndex: number, length: number): number => {
  if (length === 0) {
    return NO_ACTIVE_OPTION;
  }

  return currentIndex < 0 ? 0 : (currentIndex + 1) % length;
};

export const getPreviousIndex = (currentIndex: number, length: number): number => {
  if (length === 0) {
    return NO_ACTIVE_OPTION;
  }

  return currentIndex <= 0 ? length - 1 : currentIndex - 1;
};

/** The listbox option for a Tag Item; its id is stable so it can be the active descendant. */
export const toItemOption = (item: TagItem, listboxId: string): CommandOption => ({
  id: `${listboxId}-option-${item.id}`,
  item,
  label: item.label,
  type: "item",
});
