import { useEffect, useRef, useState } from "react";

/** Show feedback for the last clipboard write, including a refused permission. */
export const useClipboard = () => {
  const [copied, setCopied] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setFailed(false);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "NotAllowedError")) {
        throw error;
      }

      setCopied(null);
      setFailed(true);
    }

    if (timer.current !== null) {
      clearTimeout(timer.current);
    }

    timer.current = setTimeout(() => {
      setCopied(null);
      setFailed(false);
    }, 1600);
  };

  return { copied, copy, failed };
};
