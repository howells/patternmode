import { CodeBlock, ReferenceSection } from "@/components/docs-blocks";

import { CopyCommand } from "@/components/copy-command";

/**
 * "Install and use" in a component's reference: the install command, then a
 * usage sample on a dark ground that keeps its lines whole and scrolls
 * sideways rather than wrapping.
 */
export const InstallBlock = ({
  command,
  example,
  lead,
}: {
  command: string;
  example: string;
  /** One line on how the component is meant to be held. */
  lead: string;
}) => (
  <ReferenceSection id="install-title" lead={lead} title="Install and use">
    <CopyCommand command={command} />
    <CodeBlock>{example}</CodeBlock>
  </ReferenceSection>
);
