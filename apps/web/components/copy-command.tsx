"use client";

import { CheckIcon, CopyIcon } from "./copy-icons";
import { useClipboard } from "./use-clipboard";

/** Splits "npx shadcn add url" into the quiet tool and the part you'd change. */
const splitCommand = (command: string): [string, string] => {
  const match = /^(?<tool>(?:npx shadcn add|pnpm add|npm install|npm i) )(?<rest>.*)$/u.exec(
    command,
  );

  return [match?.groups?.tool ?? "", match?.groups?.rest ?? command];
};

/**
 * A one-line install command with a copy button. The command stays real,
 * selectable text; the button announces the copy through a live region.
 */
export const CopyCommand = ({ command }: { command: string }) => {
  const [tool, rest] = splitCommand(command);
  const { copy, copied, failed } = useClipboard();

  return (
    <div className="copy-command">
      <code className="copy-command-text">
        {tool === "" ? null : <span className="copy-command-tool">{tool}</span>}
        {rest}
      </code>
      <button
        aria-label={`Copy ${command}`}
        className="copy-command-button"
        onClick={() => {
          void copy(command);
        }}
        type="button"
      >
        {copied === null ? <CopyIcon /> : <CheckIcon />}
      </button>
      <span aria-live="polite" className="sr-only">
        {failed && "Couldn’t copy to clipboard"}
        {copied !== null && "Copied to clipboard"}
      </span>
    </div>
  );
};
