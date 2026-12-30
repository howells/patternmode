import Link from "next/link";
import type { ReactNode } from "react";
import { Fragment } from "react";

import { ReferenceRows } from "@/components/docs-blocks";
import { ScrollPane } from "@/components/scroll-pane";
import { SiteFooter } from "@/components/site-footer";
import { findEntry } from "@/lib/catalogue";
import { readPackageFacts } from "@/lib/package-facts";

import "./component-frame.css";

/**
 * Every component page, one column that scrolls under the header: the name
 * and what it does beside the package facts, the live demo on a full-width
 * plate, then the reference as sections, each titled on the left.
 */
export const ComponentFrame = ({
  caption,
  children,
  demo,
  plate = "fit",
  slug,
  touchCaption,
}: {
  /** One line under the plate saying what to try. */
  caption: string;
  children: ReactNode;
  demo: ReactNode;
  /** "fit" sizes the plate to the demo; "stage" gives a fixed 540px stage for
      a demo that places itself absolutely, like a page with a sheet over it. */
  plate?: "fit" | "flush" | "stage";
  slug: string;
  touchCaption?: string | undefined;
}) => {
  const entry = findEntry(slug);
  const facts = readPackageFacts(entry.packageName);
  const related = entry.related.map((relatedSlug) => findEntry(relatedSlug));

  return (
    <ScrollPane
      as="main"
      aria-labelledby="component-title"
      className="frame"
      id="content"
      memoryKey={`${slug}:page`}
      tabIndex={-1}
    >
      <div className="frame-page">
        <header className="frame-identity">
          <div className="frame-name">
            <Link className="frame-breadcrumb" href="/components">
              Components
            </Link>
            <h1 className="frame-title" id="component-title">
              {entry.name}
            </h1>
            <p className="frame-lead">{entry.lead}</p>
          </div>
          <dl className="package-facts">
            <div>
              <dt>Package</dt>
              <dd className="package-fact-code">{entry.packageName}</dd>
            </div>
            <div>
              <dt>Version</dt>
              <dd className="package-fact-code">{facts.version}</dd>
            </div>
            <div>
              <dt>Needs</dt>
              <dd className="package-fact-code">
                {facts.needs.map((name, index) => (
                  <Fragment key={name}>
                    {index > 0 ? ", " : null}
                    <span className="package-peer">{name}</span>
                  </Fragment>
                ))}
              </dd>
            </div>
            <div>
              <dt>Licence</dt>
              <dd>{facts.licence}</dd>
            </div>
          </dl>
        </header>

        <section aria-label={`${entry.name} demo`} className="frame-stage">
          <div className="frame-plate" data-plate={plate}>
            {demo}
          </div>
          <p className="frame-caption">
            {touchCaption === undefined ? (
              caption
            ) : (
              <>
                <span className="frame-caption-pointer">{caption}</span>
                <span className="frame-caption-touch">{touchCaption}</span>
              </>
            )}
          </p>
        </section>

        {children}

        <ReferenceRows
          id="access-title"
          lead={entry.access.intro}
          rows={entry.access.rows}
          title={entry.access.title}
        />

        <nav aria-labelledby="related-title" className="reference-block">
          <div className="reference-heading">
            <h2 className="reference-title" id="related-title">
              Related
            </h2>
          </div>
          <ul className="related-list">
            {related.map((item) => (
              <li key={item.slug}>
                <Link className="related-card" href={`/${item.slug}`}>
                  <span className="related-name">{item.name}</span>
                  <span className="related-line">{item.relatedLine}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <SiteFooter />
      </div>
    </ScrollPane>
  );
};
