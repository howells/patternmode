import type { Metadata } from "next";

import { CatalogueBento } from "@/components/catalogue-bento";
import { ScrollPane } from "@/components/scroll-pane";
import { SiteFooter } from "@/components/site-footer";
import { ALL_TILES } from "@/lib/bento";
import { catalogue } from "@/lib/catalogue";

import "./components.css";

export const metadata: Metadata = {
  description:
    "The Patternmode catalogue, with working examples of Stacksheet, DataGrid, Filters, ImageRegion and the other React components.",
  title: "Components | Patternmode",
};

export default function ComponentsPage() {
  return (
    <ScrollPane
      as="main"
      aria-labelledby="components-title"
      className="components-pane"
      id="content"
      memoryKey="components"
      tabIndex={-1}
    >
      <div className="components-page">
        <header className="components-title">
          <div className="components-name">
            <h1 className="components-heading" id="components-title">
              Components
            </h1>
            <p className="components-lead">
              Small React packages, each doing one job and taking its look from your shadcn theme.
            </p>
          </div>
          <p className="components-count">{catalogue.length} components</p>
        </header>
        <CatalogueBento tiles={ALL_TILES} />
        <SiteFooter />
      </div>
    </ScrollPane>
  );
}
