import type { ReactNode } from "react";

import { ReferenceSection } from "@/components/docs-blocks";

/**
 * The reference's "States and variants": each cell is a live specimen on a
 * quiet inset, named, with the prop that produces it. The stage keeps the
 * one composed demo; the variations wait here beside it.
 */
export const VariantsBlock = ({
  children,
  id,
  lead,
  listClassName,
  title = "States and variants",
}: {
  children: ReactNode;
  id: string;
  listClassName?: string;
  lead: string;
  title?: string;
}) => (
  <ReferenceSection id={id} lead={lead} title={title}>
    <ul
      className={listClassName === undefined ? "variant-cells" : `variant-cells ${listClassName}`}
    >
      {children}
    </ul>
  </ReferenceSection>
);

export const VariantCell = ({
  children,
  code,
  name,
}: {
  children: ReactNode;
  code: string;
  name: string;
}) => (
  <li className="variant-cell">
    <div className="variant-preview">{children}</div>
    <div className="variant-caption">
      <p className="variant-name">{name}</p>
      <code className="variant-code">{code}</code>
    </div>
  </li>
);
