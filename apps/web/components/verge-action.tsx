import type { ReactNode } from "react";

import "./verge-action.css";

type ActionName = "edit" | "more";

const ICONS: Record<ActionName, ReactNode> = {
  edit: <path d="M10.5 2.5l3 3L6 13H3v-3z" strokeLinecap="round" strokeLinejoin="round" />,
  more: (
    <g fill="currentColor" stroke="none">
      <circle cx="3.5" cy="8" r="1.4" />
      <circle cx="8" cy="8" r="1.4" />
      <circle cx="12.5" cy="8" r="1.4" />
    </g>
  ),
};

export const ActionIcon = ({ action }: { action: ActionName }) => (
  <svg
    aria-hidden="true"
    fill="none"
    height="16"
    stroke="currentColor"
    strokeWidth="1.5"
    viewBox="0 0 16 16"
    width="16"
  >
    {ICONS[action]}
  </svg>
);

/** A static slot illustration in the variants. */
export const ActionSample = ({ action }: { action: ActionName }) => (
  <span aria-hidden="true" className="verge-action">
    <ActionIcon action={action} />
  </span>
);
