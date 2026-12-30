"use client";

import { Dialog } from "@base-ui/react/dialog";
import { easings } from "@howells/motion";
import { m, useIsPresent } from "motion/react";
import type { Transition } from "motion/react";
import type { CSSProperties, Ref } from "react";

import { useApertoContext } from "./context";

export interface ApertoOverlayProps {
  className?: string;
  /** Internal flag used to fade the overlay during measured close transitions. */
  fadeOut?: boolean;
  ref?: Ref<HTMLDivElement>;
  style?: CSSProperties;
}

/** Overlay always fades gently regardless of the content's motion preset. */
const OVERLAY_TRANSITION: Transition = {
  duration: 0.3,
  ease: easings.customGentle,
};

const OVERLAY_TRANSITION_REDUCED: Transition = {
  duration: 0.01,
  ease: "linear",
};

const OVERLAY_TRANSITION_INSTANT: Transition = {
  duration: 0,
};

const ApertoOverlay = ({ className, fadeOut, ref, style }: ApertoOverlayProps) => {
  const ctx = useApertoContext();

  const transition = ctx.reduceMotion ? OVERLAY_TRANSITION_REDUCED : OVERLAY_TRANSITION;

  const isPresent = useIsPresent();
  const isFadingOut = fadeOut === true;

  // Once fading out, or exiting, the backdrop is only a visual: it must not
  // intercept clicks on the page behind it.
  const overlayStyle: CSSProperties | undefined =
    isFadingOut || !isPresent ? { ...style, pointerEvents: "none" } : style;

  return (
    // `hidden={false}` neutralises Base UI's `hidden: !mounted` so the backdrop
    // stays visible while Motion fades it out on close (Motion animations are
    // invisible to Base UI's `getAnimations()`-based unmount detection).
    <Dialog.Backdrop
      hidden={false}
      render={
        <m.div
          animate={{ opacity: isFadingOut ? 0 : 1 }}
          className={className}
          data-slot="aperto-overlay"
          exit={{
            opacity: 0,
            transition: isFadingOut ? OVERLAY_TRANSITION_INSTANT : transition,
          }}
          initial={{ opacity: 0 }}
          ref={ref}
          style={overlayStyle}
          transition={transition}
        />
      }
    />
  );
};

ApertoOverlay.displayName = "ApertoOverlay";

export { ApertoOverlay };
