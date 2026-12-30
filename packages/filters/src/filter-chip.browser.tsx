import { expect, it } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";

import { FilterChip } from "./filter-chip";
import { RuleEditor } from "./rule-editor";

import "../dist/styles.css";

// A native focusout can close the popover before React's bubbling blur runs.
// Clicking a heading inside a focusable scroll pane reproduces the docs.
it.each([
  {
    field: "Item",
    rule: { operator: "contains", value: "" },
    spec: { kind: "text", options: [] },
    value: "oak",
  },
  {
    field: "Price",
    rule: { operator: "eq", value: null },
    spec: { kind: "number", options: [] },
    value: "420",
  },
] as const)(
  "commits $field before leaving the chip for the surrounding page",
  async ({ field, rule, spec, value }) => {
    const events: string[] = [];
    await render(
      <main tabIndex={-1}>
        <h1>Schedule</h1>
        <FilterChip
          field={field}
          onOpenChange={(next) => {
            if (!next) {
              events.push("close");
            }
          }}
          onRemove={() => {
            events.push("remove");
          }}
        >
          <RuleEditor
            delayMs={5000}
            label={field}
            onChange={(next) => {
              if (next.operator === "contains" || next.operator === "eq") {
                events.push(String(next.value));
              }
            }}
            rule={rule}
            spec={spec}
          />
        </FilterChip>
      </main>,
    );

    await userEvent.click(page.getByRole("button", { exact: true, name: field }));
    await userEvent.fill(page.getByRole("textbox"), value);
    await userEvent.click(page.getByRole("heading", { name: "Schedule" }));
    expect(events).toStrictEqual([value, "close"]);
  },
);
