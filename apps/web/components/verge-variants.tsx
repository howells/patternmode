"use client";

import { Verge } from "@patternmode/verge";
import { useId, useState } from "react";

import { VariantCell, VariantsBlock } from "@/components/variant-cells";

import { ActionIcon, ActionSample } from "./verge-action";

import "@patternmode/verge/styles.css";
import "./verge-variants.css";

const DetailsRow = () => {
  const detailsId = useId();
  const [open, setOpen] = useState(true);

  return (
    <Verge.Root
      as="div"
      className="vv-row"
      onKeyDown={(event: React.KeyboardEvent) => {
        if (event.key === "Escape") {
          setOpen(false);
        }
      }}
    >
      <span className="vv-name">Evergreen</span>
      <Verge.Slot>
        <button
          aria-controls={open ? detailsId : undefined}
          aria-expanded={open}
          aria-label="Evergreen details"
          className="vv-more"
          onClick={() => {
            setOpen(!open);
          }}
          type="button"
        >
          <ActionIcon action="more" />
        </button>
      </Verge.Slot>
      {open ? (
        <dl className="vv-details" id={detailsId}>
          <dt>Hex</dt>
          <dd>#315C4B</dd>
          <dt>RGB</dt>
          <dd>49 92 75</dd>
        </dl>
      ) : null}
    </Verge.Root>
  );
};

export const VergeVariants = () => (
  <VariantsBlock
    id="variants-title"
    lead="Only opacity and pointer events change. The slot takes the same width at rest and revealed."
  >
    <VariantCell code="slots={3}" name="Rows align on one column">
      <div className="vv-rows">
        <Verge.Root className="vv-row">
          <span className="vv-name">
            Two<span className="vv-name-more"> controls</span>
          </span>
          <Verge.Slot slots={3} visible>
            <ActionSample action="edit" />
            <ActionSample action="more" />
          </Verge.Slot>
        </Verge.Root>
        <Verge.Root className="vv-row">
          <span className="vv-name">
            One<span className="vv-name-more"> control</span>
          </span>
          <Verge.Slot slots={3} visible>
            <ActionSample action="more" />
          </Verge.Slot>
        </Verge.Root>
      </div>
    </VariantCell>

    <VariantCell code="@media (hover: none)" name="Always visible, 48px targets">
      <Verge.Root className="vv-row vv-touch">
        <span className="vv-name">Touch</span>
        <Verge.Slot visible>
          <ActionSample action="edit" />
          <ActionSample action="more" />
        </Verge.Slot>
      </Verge.Root>
    </VariantCell>

    <VariantCell code='aria-expanded="true"' name="Stays while its details are open">
      <div className="vv-details-stage">
        <DetailsRow />
      </div>
    </VariantCell>

    <VariantCell code="visible" name="Held open mid-action">
      <Verge.Root className="vv-row">
        <span className="vv-name">Saving</span>
        <Verge.Slot visible>
          <span aria-hidden="true" className="vv-spinner">
            <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
              <path
                d="M8 2a6 6 0 1 1-6 6"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.5"
              />
            </svg>
          </span>
        </Verge.Slot>
      </Verge.Root>
    </VariantCell>
  </VariantsBlock>
);
