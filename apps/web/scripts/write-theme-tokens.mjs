import { writeFileSync } from "node:fs";
import path from "node:path";

import theme from "../../../packages/theme/registry/theme/item.json" with { type: "json" };

const root = path.resolve(import.meta.dirname, "../../..");
const dest = path.join(root, "apps/web/app/theme-tokens.css");

/**
 * @param {Record<string, string>} tokens - One mode's tokens from item.json.
 * @returns {string} One custom property declaration per token.
 */
const tokenLines = (tokens) =>
  Object.entries(tokens)
    .map(([name, value]) => `  --${name}: ${value};`)
    .join("\n");

/*
 * Light on :root, dark when next-themes puts `dark` on <html> (the reader's
 * choice, or their system's). `.theme-light` and `.theme-dark` hold one mode
 * whatever the page does: the install band, the dark specimens, Home's two
 * token lists. A scope sets its own text colour, since `color` resolves where
 * it is declared and would otherwise inherit the page's.
 */
writeFileSync(
  dest,
  [
    "/* Written by scripts/write-theme-tokens.mjs from packages/theme. Do not edit. */",
    `:root,\n.theme-light {\n  color-scheme: light;\n${tokenLines(theme.cssVars.light)}\n}`,
    `:root.dark,\n.theme-dark {\n  color-scheme: dark;\n${tokenLines(theme.cssVars.dark)}\n}`,
    ".theme-light,\n.theme-dark {\n  color: var(--foreground);\n}",
    "",
  ].join("\n"),
);

console.log(`Wrote the light and dark theme tokens to ${path.relative(root, dest)}.`);
