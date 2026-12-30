import { useCallback, useRef, useState } from "react";

import type { ImageRegionProps } from "./image-region";
import { MIN_EDGE, sameArea } from "./region-math";
import type { ImageRegionAction, ImageRegionValue } from "./region-math";

export interface Preview {
  area: ImageRegionValue;
  kind: Exclude<ImageRegionAction, "clear">;
}

interface Edit extends Preview {
  before: ImageRegionValue | null;
  notify: ImageRegionProps["onChange"];
}

/** Keep the starting value even when the host shows previews through its own state. */
export const useRegionEdit = ({ onChange, onCommit, value }: ImageRegionProps) => {
  const current = useRef<Edit | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);

  const show = (next: Preview) => {
    const edit = current.current;

    if (edit && sameArea(edit.area, next.area)) {
      return;
    }

    current.current = {
      ...next,
      before: edit ? edit.before : value,
      notify: onChange,
    };
    setPreview(next);
    onChange?.(next.area, next.kind);
  };

  // Native blur and pointer listeners need the same cancel callback throughout a gesture.
  const cancel = useCallback(() => {
    const edit = current.current;
    current.current = null;
    setPreview(null);
    edit?.notify?.(edit.before, edit.kind);
  }, []);

  const finish = (release?: Preview) => {
    const next = release ?? current.current;
    const before = current.current ? current.current.before : value;

    // Subtraction at exactly 3% can leave the last bit below the threshold.
    if (
      !next ||
      Math.min(next.area.w, next.area.h) + Number.EPSILON < MIN_EDGE ||
      sameArea(before, next.area)
    ) {
      cancel();

      return;
    }

    current.current = null;
    setPreview(null);
    onCommit(next.area, next.kind);
  };

  return { cancel, current, finish, preview, show };
};
