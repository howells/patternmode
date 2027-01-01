import type { ApiSection } from "@/components/docs-blocks";
import { ReferenceSection } from "@/components/docs-blocks";
import { PackageDocs } from "@/components/package-docs";
import { StacksheetDemo } from "@/components/stacksheet-demo";
import { StacksheetExamples } from "@/components/stacksheet-examples";
import { StacksheetVariants } from "@/components/stacksheet-variants";
import { componentMetadata } from "@/lib/catalogue";

export const metadata = componentMetadata("stacksheet");

const stacksheetApi: ApiSection[] = [
  {
    description: "Creates an isolated sheet stack instance.",
    name: "createStacksheet",
    props: [
      {
        description:
          "Side, width, height, modal behavior, drag settings, snap points, and spring presets.",
        name: "config",
        type: "StacksheetConfig",
      },
      {
        description:
          "Wraps the app and renders the stack portal. Pass registered sheets and optional class overrides. Pass onDismiss to ask before a sheet closes.",
        name: "StacksheetProvider",
        type: "Component",
      },
      {
        description: "Returns open, push, navigate, replace, swap, setData, pop, remove and close.",
        name: "useSheet",
        type: "Hook",
      },
      {
        description:
          'Pass ariaLabel, dismissible, width or height last to open, push, replace, navigate or swap. Width sets the size of a side sheet in pixels. A bottom sheet can use "full" or "fit" up to 85dvh.',
        name: "options",
        type: "SheetPresentationOptions",
      },
    ],
  },
  {
    description: "Composable Sheet Parts for custom layouts.",
    name: "Sheet",
    props: [
      {
        description: "Sheet regions with scroll and drag handling.",
        name: "Header / Body / Footer",
        type: "Components",
      },
      {
        description: "Built-in navigation controls for nested stacks.",
        name: "Back / Close",
        type: "Components",
      },
    ],
  },
];

const stacksheetExample = `"use client";

import { createStacksheet } from "@patternmode/stacksheet";
import "@patternmode/stacksheet/styles.css";

const { StacksheetProvider, useSheet } = createStacksheet<{
  Settings: { title: string };
}>();

function Settings({ title }: { title: string }) {
  return <h2>{title}</h2>;
}

function OpenSettings() {
  const { open } = useSheet();
  return (
    <button type="button" onClick={() => open("Settings", "settings", { title: "Settings" })}>
      Open
    </button>
  );
}

export function Example() {
  return (
    <StacksheetProvider sheets={{ Settings }}>
      <OpenSettings />
    </StacksheetProvider>
  );
}`;

export default function StacksheetPage() {
  return (
    <PackageDocs
      api={stacksheetApi}
      plate="stage"
      caption="Two sheets deep. Back or Escape returns to the last sheet. Close clears the stack."
      demo={<StacksheetDemo />}
      example={stacksheetExample}
      installLead="Create the stack once, wrap the app in its provider, then open sheets from any component."
      slug="stacksheet"
      touchCaption="Two sheets deep. Back returns to the last sheet. Close clears the stack."
      variants={<StacksheetVariants />}
    >
      <ReferenceSection id="examples-title" title="Examples">
        <StacksheetExamples />
      </ReferenceSection>
    </PackageDocs>
  );
}
