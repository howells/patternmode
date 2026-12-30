"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

interface UseDebouncedDraftOptions<T> {
  delayMs: number;
  equals?: (a: T, b: T) => boolean;
  normalize?: (value: T) => T;
  onCommit: (value: T) => void;
  /** An input method is still composing the text. */
  paused?: boolean;
  value: T;
}

const defaultEquals = <T>(a: T, b: T): boolean => Object.is(a, b);
const identity = <T>(value: T): T => value;

/**
 * Keeps a local draft while typing and commits it after a pause. Ignores our
 * own delayed echoes while the user keeps typing, and syncs genuine external
 * changes without firing a redundant commit.
 */
export const useDebouncedDraft = <T>({
  delayMs,
  equals = defaultEquals,
  normalize = identity,
  onCommit,
  paused = false,
  value,
}: UseDebouncedDraftOptions<T>) => {
  const [draft, setDraft] = useState(value);
  const [given, setGiven] = useState(value);
  const [pending, setPending] = useState<{ value: T }[]>([]);
  const latest = pending.at(-1);
  const committed = latest === undefined ? given : latest.value;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const committedRef = useRef(value);

  if (!equals(given, value)) {
    setGiven(value);

    // An older reply can arrive even after the latest one. While there
    // is no edit in flight, the same value can be a deliberate Back.
    const editing = !equals(given, committed) || !equals(normalize(draft), committed);

    const echo = pending.some((entry) => equals(value, entry.value));

    if (!echo || !editing) {
      setPending([]);

      if (!equals(value, normalize(draft))) {
        setDraft(value);
      }
    } else if (!equals(value, committed)) {
      setPending(pending.filter((entry) => !equals(value, entry.value)));
    }
  }

  useEffect(() => {
    committedRef.current = committed;
  }, [committed]);

  const commit = (next: T) => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const normalized = normalize(next);

    if (!equals(normalized, committedRef.current)) {
      committedRef.current = normalized;
      // Once the parent has caught up, start a fresh batch.
      const batch = equals(given, committed) ? [] : pending;
      setPending([...batch, { value: normalized }]);
      onCommit(normalized);
    }
  };

  const commitFromEffect = useEffectEvent(commit);
  const isDirty = !paused && !equals(normalize(draft), committed);

  useEffect(() => {
    if (!isDirty) {
      return () => {
        // Already synchronized.
      };
    }

    const timer = setTimeout(() => {
      timerRef.current = null;
      commitFromEffect(draft);
    }, delayMs);

    timerRef.current = timer;

    return () => {
      clearTimeout(timer);

      if (timerRef.current === timer) {
        timerRef.current = null;
      }
    };
  }, [delayMs, draft, isDirty]);

  return {
    draft,
    flush: () => {
      commit(draft);
    },
    setDraft,
  };
};
