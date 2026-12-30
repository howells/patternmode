"use client";

import { Menu } from "@base-ui/react/menu";
import { NumberField } from "@base-ui/react/number-field";
import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";

import { FilterOptions } from "./filter-options";
import {
  filterOperators,
  isBetweenDatesRule,
  isBetweenRule,
  isDateRule,
  isNumberRule,
  isOptionRule,
  isTextRule,
  operatorLabels,
  withOperator,
} from "./filter-rules";
import type {
  BetweenDatesRule,
  BetweenRule,
  DateRule,
  FilterRule,
  FilterSpec,
  NumberRule,
  TextRule,
} from "./filter-rules";
import { useDebouncedDraft } from "./use-debounced-draft";

type Change = (rule: FilterRule) => void;

const DEFAULT_DEBOUNCE_MS = 150;

const sameRange = (
  a: readonly [number | null, number | null],
  b: readonly [number | null, number | null],
): boolean => a[0] === b[0] && a[1] === b[1];

const NumberInput = ({
  autoFocus = false,
  label,
  onBlur,
  onChange,
  onCommitKey,
  placeholder,
  value,
}: {
  autoFocus?: boolean;
  label: string;
  onBlur?: () => void;
  onChange: (value: number | null) => void;
  onCommitKey?: () => void;
  placeholder: string;
  value: number | null;
}) => (
  <NumberField.Root
    className="patternmode-rule-editor__number-root"
    onValueChange={(next) => {
      onChange(next);
    }}
    value={value}
  >
    <NumberField.Group className="patternmode-rule-editor__number-group">
      <NumberField.Input
        aria-label={label}
        autoFocus={autoFocus}
        className="patternmode-rule-editor__input"
        onBlurCapture={onBlur}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === "Escape") {
            onCommitKey?.();
          }
        }}
        placeholder={placeholder}
      />
    </NumberField.Group>
  </NumberField.Root>
);

const RangeValue = ({
  delayMs,
  onChange,
  rule,
}: {
  delayMs: number;
  onChange: Change;
  rule: BetweenRule;
}) => {
  const { draft, flush, setDraft } = useDebouncedDraft<readonly [number | null, number | null]>({
    delayMs,
    equals: sameRange,
    onCommit: (next) => {
      onChange({ operator: "between", value: [next[0], next[1]] });
    },
    value: rule.value,
  });

  const [min, max] = draft;

  return (
    <div className="patternmode-rule-editor__range">
      <NumberInput
        autoFocus
        label="From"
        onBlur={flush}
        onChange={(value) => {
          setDraft([value, max]);
        }}
        onCommitKey={flush}
        placeholder="From"
        value={min}
      />
      <span aria-hidden="true" className="patternmode-rule-editor__dash">
        –
      </span>
      <NumberInput
        label="To"
        onBlur={flush}
        onChange={(value) => {
          setDraft([min, value]);
        }}
        onCommitKey={flush}
        placeholder="To"
        value={max}
      />
    </div>
  );
};

const TextValue = ({
  delayMs,
  label,
  onChange,
  rule,
}: {
  delayMs: number;
  label: string;
  onChange: Change;
  rule: TextRule;
}) => {
  const [composing, setComposing] = useState(false);

  const { draft, flush, setDraft } = useDebouncedDraft({
    delayMs,
    onCommit: (next) => {
      onChange({ operator: rule.operator, value: next });
    },
    paused: composing,
    value: rule.value,
  });

  return (
    <div className="patternmode-rule-editor__field">
      <input
        aria-label={`${label} ${operatorLabels[rule.operator]}`}
        autoFocus
        className="patternmode-rule-editor__input"
        onBlurCapture={composing ? undefined : flush}
        onChange={(event) => {
          setDraft(event.target.value);
        }}
        onCompositionEnd={() => {
          setComposing(false);
        }}
        onCompositionStart={() => {
          setComposing(true);
        }}
        onKeyDown={(event) => {
          const isComposing = event.nativeEvent.isComposing || composing;

          if (isComposing) {
            return;
          }

          if (event.key === "Enter" || event.key === "Escape") {
            flush();
          }
        }}
        placeholder="Type a value"
        type="text"
        value={draft}
      />
    </div>
  );
};

const NumberValue = ({
  delayMs,
  label,
  onChange,
  rule,
}: {
  delayMs: number;
  label: string;
  onChange: Change;
  rule: NumberRule;
}) => {
  const { draft, flush, setDraft } = useDebouncedDraft<number | null>({
    delayMs,
    onCommit: (next) => {
      onChange({ operator: rule.operator, value: next });
    },
    value: rule.value,
  });

  return (
    <div className="patternmode-rule-editor__field">
      <NumberInput
        autoFocus
        label={`${label} ${operatorLabels[rule.operator]}`}
        onBlur={flush}
        onChange={setDraft}
        onCommitKey={flush}
        placeholder="Type a number"
        value={draft}
      />
    </div>
  );
};

const DateValue = ({
  label,
  onChange,
  rule,
}: {
  label: string;
  onChange: Change;
  rule: DateRule;
}) => (
  <div className="patternmode-rule-editor__field">
    <input
      aria-label={`${label} ${operatorLabels[rule.operator]}`}
      autoFocus
      className="patternmode-rule-editor__input"
      onChange={(event) => {
        onChange({ operator: rule.operator, value: event.target.value });
      }}
      type="date"
      value={rule.value}
    />
  </div>
);

const DateRangeValue = ({ onChange, rule }: { onChange: Change; rule: BetweenDatesRule }) => {
  const [min, max] = rule.value;

  return (
    <div className="patternmode-rule-editor__range">
      <input
        aria-label="From date"
        autoFocus
        className="patternmode-rule-editor__input"
        onChange={(event) => {
          const next = event.target.value === "" ? null : event.target.value;
          onChange({ operator: "between_dates", value: [next, max] });
        }}
        type="date"
        value={min ?? ""}
      />
      <span aria-hidden="true" className="patternmode-rule-editor__dash">
        –
      </span>
      <input
        aria-label="To date"
        className="patternmode-rule-editor__input"
        onChange={(event) => {
          const next = event.target.value === "" ? null : event.target.value;
          onChange({ operator: "between_dates", value: [min, next] });
        }}
        type="date"
        value={max ?? ""}
      />
    </div>
  );
};

const RuleValue = ({
  delayMs,
  label,
  onChange,
  rule,
  spec,
}: {
  delayMs: number;
  label: string;
  onChange: Change;
  rule: FilterRule;
  spec: FilterSpec;
}) => {
  if (isOptionRule(rule)) {
    return (
      <FilterOptions
        label={label.toLocaleLowerCase()}
        multiple
        onChange={(values) => {
          onChange({ operator: rule.operator, value: [...values] });
        }}
        options={spec.options}
        selected={rule.value}
      />
    );
  }

  if (isBetweenRule(rule)) {
    return <RangeValue delayMs={delayMs} onChange={onChange} rule={rule} />;
  }

  if (isBetweenDatesRule(rule)) {
    return <DateRangeValue onChange={onChange} rule={rule} />;
  }

  if (isDateRule(rule)) {
    return <DateValue label={label} onChange={onChange} rule={rule} />;
  }

  if (isTextRule(rule)) {
    return <TextValue delayMs={delayMs} label={label} onChange={onChange} rule={rule} />;
  }

  if (isNumberRule(rule)) {
    return <NumberValue delayMs={delayMs} label={label} onChange={onChange} rule={rule} />;
  }

  return null;
};

export interface RuleEditorProps {
  /** Debounce delay in ms for text and number rule edits. Defaults to 150. */
  delayMs?: number;
  label: string;
  onChange: Change;
  rule: FilterRule;
  spec: FilterSpec;
}

/** A filter chip's editor: the field label, its operator menu, then its value. */
export const RuleEditor = ({
  delayMs = DEFAULT_DEBOUNCE_MS,
  label,
  onChange,
  rule,
  spec,
}: RuleEditorProps) => {
  const operators = filterOperators[spec.kind];

  return (
    <>
      <div className="patternmode-rule-editor__header">
        <span className="patternmode-rule-editor__title">{label}</span>
        <Menu.Root>
          <Menu.Trigger className="patternmode-rule-editor__operator">
            {operatorLabels[rule.operator]}
            <ChevronDown aria-hidden="true" className="patternmode-filters-icon-xs" />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner
              align="start"
              className="patternmode-filters-positioner"
              collisionPadding={24}
              sideOffset={4}
            >
              <Menu.Popup className="patternmode-filters-menu">
                <Menu.RadioGroup
                  onValueChange={(value) => {
                    const operator = operators.find((option) => option === value);

                    if (operator !== undefined) {
                      onChange(withOperator(rule, operator));
                    }
                  }}
                  value={rule.operator}
                >
                  {operators.map((operator) => (
                    <Menu.RadioItem
                      className="patternmode-filters-menu__item"
                      key={operator}
                      value={operator}
                    >
                      <span className="patternmode-filters-menu__indicator">
                        <Menu.RadioItemIndicator>
                          <Check aria-hidden="true" className="patternmode-filters-icon-xs" />
                        </Menu.RadioItemIndicator>
                      </span>
                      {operatorLabels[operator]}
                    </Menu.RadioItem>
                  ))}
                </Menu.RadioGroup>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </div>
      <RuleValue
        delayMs={delayMs}
        key={rule.operator}
        label={label}
        onChange={onChange}
        rule={rule}
        spec={spec}
      />
    </>
  );
};
