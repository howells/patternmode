"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

interface UseDebouncedDraftOptions<T> {
  delayMs: number;
  equals?: (a: T, b: T) => boolean;
  normalize?: (value: T) => T;
  onCommit: (value: T) => void;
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
  value,
}: UseDebouncedDraftOptions<T>) => {
  const [draft, setDraft] = useState(value);
  const [given, setGiven] = useState(value);
  const [committed, setCommitted] = useState(value);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const committedRef = useRef(value);

  if (!equals(given, value)) {
    setGiven(value);
    const normalizedDraft = normalize(draft);

    if (equals(value, normalizedDraft)) {
      setCommitted(value);
    } else if (!equals(value, committed)) {
      setDraft(value);
      setCommitted(value);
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
      setCommitted(normalized);
      onCommit(normalized);
    }
  };

  const commitFromEffect = useEffectEvent(commit);
  const isDirty = !equals(normalize(draft), committed);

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
