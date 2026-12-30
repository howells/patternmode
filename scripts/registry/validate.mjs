import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { z } from "zod";

/**
 * Checks on what `shadcn build` emitted, run on every build.
 */

/**
 * shadcn's theme-variable vocabulary: the only names permitted in the theme
 * item's `cssVars.light`/`.dark`, apart from `shadow-*`.
 */
const CANONICAL_CSS_VARS = new Set(
  `background foreground card card-foreground popover popover-foreground primary
   primary-foreground secondary secondary-foreground muted muted-foreground accent
   accent-foreground destructive destructive-foreground border input ring radius
   chart-1 chart-2 chart-3 chart-4 chart-5 sidebar sidebar-foreground sidebar-primary
   sidebar-primary-foreground sidebar-accent sidebar-accent-foreground sidebar-border
   sidebar-ring`.split(/\s+/u),
);

const cssNodeSchema = z.record(z.string(), z.unknown());

const emittedItemSchema = z.looseObject({
  css: z.unknown().optional(),
  cssVars: z
    .looseObject({
      dark: z.record(z.string(), z.string()).optional(),
      light: z.record(z.string(), z.string()).optional(),
    })
    .optional(),
  files: z.array(z.looseObject({ content: z.string().optional() })).optional(),
  name: z.string(),
});

/**
 * @param {z.infer<typeof emittedItemSchema>["cssVars"]} cssVars - The theme item's variables.
 * @returns {string[]} One message per name outside shadcn's vocabulary.
 */
const findNonCanonicalVars = (cssVars) =>
  Object.entries({ dark: cssVars?.dark, light: cssVars?.light }).flatMap(([mode, vars]) =>
    Object.keys(vars ?? {})
      .filter((key) => !CANONICAL_CSS_VARS.has(key) && !key.startsWith("shadow-"))
      .map((key) => `theme cssVars.${mode} has non-canonical key "${key}"`),
  );

/**
 * Find at-rules that hold declarations inside a style rule. `shadcn add` lifts
 * such an at-rule out of its rule, which leaves the declarations with no
 * selector, and browsers drop them.
 * @param {unknown} node - A registry-item `css` object or a value inside one.
 * @param {string | null} selector - The style rule the node sits in, if any.
 * @returns {string[]} One `selector > at-rule` path per offender.
 */
const findNestedAtRules = (node, selector = null) =>
  Object.entries(cssNodeSchema.safeParse(node).data ?? {}).flatMap(([key, value]) => {
    const isAtRule = key.startsWith("@");

    const holdsDeclarations = Object.values(cssNodeSchema.safeParse(value).data ?? {}).some(
      (child) => z.string().safeParse(child).success,
    );

    return [
      ...(isAtRule && selector !== null && holdsDeclarations ? [`${selector} > ${key}`] : []),
      ...findNestedAtRules(value, isAtRule ? selector : key),
    ];
  });

/**
 * Throw unless the emitted registry holds exactly the expected items, the
 * theme's cssVars are canonical, no item leaks an internal specifier, and no
 * item's `css` nests an at-rule that `shadcn add` would break.
 * @param {string} outputDir - Absolute output directory.
 * @param {string[]} expectedNames - Every item name that was staged.
 * @returns {void}
 */
export const validateOutput = (outputDir, expectedNames) => {
  /** @type {string[]} */
  const failures = [];

  const items = readdirSync(outputDir)
    .filter((file) => file.endsWith(".json") && file !== "registry.json")
    .map((file) => {
      const parsed = emittedItemSchema.safeParse(
        JSON.parse(readFileSync(path.join(outputDir, file), "utf-8")),
      );

      if (!parsed.success) {
        throw new Error(`${file} is not a registry item: ${parsed.error.message}`);
      }

      return parsed.data;
    });

  const names = items.map((item) => item.name).toSorted();
  const expected = expectedNames.toSorted();

  if (names.join(",") !== expected.join(",")) {
    failures.push(`expected items [${expected.join(", ")}], got [${names.join(", ")}]`);
  }

  failures.push(...findNonCanonicalVars(items.find((item) => item.name === "theme")?.cssVars));

  for (const item of items) {
    const blobs = [
      ...(item.files ?? []).map((file) => file.content ?? ""),
      JSON.stringify(item.css ?? {}),
    ];

    if (blobs.some((blob) => /["']@(?:patternmode|howells)\//u.test(blob))) {
      failures.push(`item "${item.name}" leaks an internal specifier`);
    }

    for (const rule of findNestedAtRules(item.css)) {
      failures.push(`item "${item.name}" nests an at-rule in a rule: ${rule}`);
    }
  }

  if (failures.length > 0) {
    throw new Error(
      `Registry validation failed:\n${failures.map((line) => `  - ${line}`).join("\n")}`,
    );
  }
};
