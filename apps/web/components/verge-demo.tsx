"use client";

import { Verge } from "@patternmode/verge";
import { useRef, useState } from "react";

import { CheckIcon, CopyIcon } from "./copy-icons";
import { useClipboard } from "./use-clipboard";
import { ActionIcon } from "./verge-action";

import "@patternmode/verge/styles.css";
import "./verge-demo.css";

const ROWS = [
  { hex: "#315C4B", name: "Evergreen" },
  { hex: "#D9A441", name: "Saffron" },
  { hex: "#9B3D32", name: "Oxblood" },
  { hex: "#E8DCC4", name: "Linen" },
] as const;

const selectName = (input: HTMLInputElement | null) => {
  input?.focus();
  input?.select();
};

const ColourRow = ({
  name: initialName,
  hex,
  copied,
  copy,
}: {
  name: string;
  hex: string;
  copied: boolean;
  copy: (hex: string) => Promise<void>;
}) => {
  const [name, setName] = useState(initialName);
  const [editing, setEditing] = useState(false);
  const pencil = useRef<HTMLButtonElement>(null);

  return (
    <Verge.Root as="li" className="verge-demo-row">
      {editing ? (
        <input
          aria-label="Colour name"
          className="verge-demo-input"
          defaultValue={name}
          maxLength={40}
          onBlur={(event) => {
            setName(event.currentTarget.value.trim() || name);
            setEditing(false);
          }}
          onKeyDown={(event) => {
            if (
              event.nativeEvent.isComposing ||
              (event.key !== "Enter" && event.key !== "Escape")
            ) {
              return;
            }

            event.preventDefault();

            if (event.key === "Escape") {
              event.currentTarget.value = name;
            }

            pencil.current?.focus();
          }}
          ref={selectName}
        />
      ) : (
        <span className="verge-demo-name">{name}</span>
      )}
      <span className="verge-demo-hex">{hex}</span>
      <Verge.Slot slots={2} visible={copied}>
        <button
          aria-label={editing ? "Save name" : `Rename ${name}`}
          className="verge-action"
          onClick={(event) => {
            if (editing) {
              event.currentTarget.focus();
            } else {
              setEditing(true);
            }
          }}
          onMouseDown={(event) => {
            // Save on click. Letting the input blur here would turn the click into Rename.
            if (editing) {
              event.preventDefault();
            }
          }}
          ref={pencil}
          type="button"
        >
          {editing ? <CheckIcon size={16} /> : <ActionIcon action="edit" />}
        </button>
        <button
          aria-label={`Copy ${hex}`}
          className="verge-action"
          onClick={() => {
            void copy(hex);
          }}
          type="button"
        >
          {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
        </button>
      </Verge.Slot>
    </Verge.Root>
  );
};

export const VergeDemo = () => {
  const { copied, copy, failed } = useClipboard();

  return (
    <>
      <ul className="verge-demo-list">
        {ROWS.map((row) => (
          <ColourRow {...row} copied={copied === row.hex} copy={copy} key={row.hex} />
        ))}
      </ul>
      <span aria-live="polite" className="sr-only">
        {failed && "Couldn’t copy to clipboard"}
        {copied !== null && `Copied ${copied}`}
      </span>
    </>
  );
};
