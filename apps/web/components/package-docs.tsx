import type { ReactNode } from "react";

import { ComponentFrame } from "@/components/component-frame";
import { ApiTable, ReferenceSection } from "@/components/docs-blocks";
import type { ApiSection } from "@/components/docs-blocks";
import { InstallBlock } from "@/components/install-block";
import { findEntry } from "@/lib/catalogue";
import { readPackageFacts } from "@/lib/package-facts";

/** Any React app already has these, so the install command leaves them out. */
const HOST_PEERS = new Set(["react", "react-dom"]);

/**
 * The component page every package shares: the demo on its plate, then the
 * reference: states and variants, install and use, the Core API, and any
 * blocks of the page's own. The install command names the package and the
 * peers it needs, read from its manifest.
 *
 * Each page keeps its own route so it bundles only its own demo; one dynamic
 * route would ship every demo's JS and CSS to every page.
 */
export const PackageDocs = ({
  api,
  caption,
  children,
  demo,
  example,
  installLead,
  plate,
  slug,
  touchCaption,
  variants,
}: {
  api: ApiSection[];
  /** One line under the plate saying what to try. */
  caption: string;
  /** Further reference blocks, after the Core API. */
  children?: ReactNode;
  demo: ReactNode;
  /** The usage sample under the install command. */
  example: string;
  /** One line on how the component is meant to be held. */
  installLead: string;
  plate?: "fit" | "flush" | "stage";
  slug: string;
  touchCaption?: string;
  /** The first block in the reference: states and variants, or what the component does. */
  variants?: ReactNode;
}) => {
  const { packageName } = findEntry(slug);

  const peers = readPackageFacts(packageName).needs.filter((name) => !HOST_PEERS.has(name));

  // The grid example imports the Filters stylesheet directly, so it must
  // resolve from the app even with an isolated dependency layout.
  const styles = slug === "datagrid" ? ["@patternmode/filters"] : [];
  const command = ["npm i", packageName, ...styles, ...peers].join(" ");

  return (
    <ComponentFrame
      caption={caption}
      demo={demo}
      plate={plate}
      slug={slug}
      touchCaption={touchCaption}
    >
      {variants}
      <InstallBlock command={command} example={example} lead={installLead} />
      <ReferenceSection
        id="api-title"
        lead="The props you reach for first. The package README has the rest."
        title="Core API"
      >
        <ApiTable sections={api} />
      </ReferenceSection>
      {children}
    </ComponentFrame>
  );
};
