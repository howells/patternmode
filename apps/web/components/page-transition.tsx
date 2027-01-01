"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ViewTransition } from "react";

import "./page-transition.css";

/**
 * One page gives way to the next under the header, which stays put. Keyed by
 * path, so nothing a demo does on its own page animates the page.
 */
export const PageTransition = ({ children }: { children: ReactNode }) => {
  const pathname = usePathname();

  return (
    <ViewTransition default="none" enter="page" exit="page" key={pathname}>
      <div className="site-main">{children}</div>
    </ViewTransition>
  );
};
