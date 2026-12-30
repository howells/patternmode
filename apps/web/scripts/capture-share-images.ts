import { writeFileSync } from "node:fs";
import path from "node:path";

import { chromium } from "playwright";
import type { Page } from "playwright";

import { catalogue } from "../lib/catalogue.ts";

/**
 * Draw every page's share image from the site itself.
 *
 *   pnpm --filter @howells/patternmode-web share-images http://localhost:3000
 *
 * Opens the running site, lays the page's name beside its catalogue drawing in
 * the site's own type and colour, and writes `opengraph-image.png` (and its alt
 * text) into the route's folder, where Next.js links it. Run it again when a
 * drawing, name or line changes, or a component is added.
 */

const [base] = globalThis.process.argv.slice(2);

if (base === undefined) {
  throw new Error("usage: node scripts/capture-share-images.ts <running site URL>");
}

const appDir = path.resolve(import.meta.dirname, "../app");
const SIZE = { height: 630, width: 1200 };

/** The drawings that stand for the whole catalogue on the Components image. */
const CATALOGUE_SLUGS = ["swatch", "parquet", "halo", "deck"];

/** What to frame when it isn't the whole drawing: Stacksheet's sheets, not the page behind them. */
const SUBJECTS = new Map([["stacksheet", ".bg-card"]]);

/** Use the phone layout to keep these wide controls readable in the card. */
const NARROW = new Set(["datagrid", "filters"]);

const browser = await chromium.launch();

const context = await browser.newContext({
  colorScheme: "light",
  deviceScaleFactor: 2,
  reducedMotion: "reduce",
  viewport: { height: 900, width: 1440 },
});

interface Drawing {
  narrow: boolean;
  selector: string;
  /** Which of the element's children to frame. */
  subject: string;
}

interface ShareImage {
  /** One drawing, or four for a grid. */
  art: Drawing[];
  /** The route's folder inside `app`. */
  folder: string;
  footer: string;
  line: string;
  title: string;
}

/** Lay one share image over the open page and save it. */
const capture = async (page: Page, image: ShareImage) => {
  await page.evaluate(({ art, footer, line, title }) => {
    // oxlint-disable-next-line unicorn/consistent-function-scoping -- this callback is sent to the browser, so it can only use what it contains
    const text = (content: string, css: string) => {
      const element = document.createElement("div");
      element.textContent = content;
      element.style.cssText = css;

      return element;
    };

    const frame = document.createElement("div");
    frame.dataset.shareImage = "";
    frame.style.cssText =
      "position:fixed;inset:0 auto auto 0;z-index:99;width:1200px;height:630px;display:flex;overflow:hidden;background:var(--background);color:var(--foreground)";
    const copy = document.createElement("div");
    copy.style.cssText =
      "display:flex;flex:1;flex-direction:column;padding:56px 48px 52px 64px;min-width:0";
    copy.append(
      text("Patternmode", "font:500 24px/32px var(--font-sans)"),
      text(
        title,
        `margin-top:auto;font:400 ${title.length > 20 ? 56 : 92}px/1.06 var(--font-serif);letter-spacing:-0.03em;text-wrap:balance`,
      ),
      text(
        line,
        "margin-top:20px;font:450 27px/38px var(--font-sans);color:var(--muted-foreground);text-wrap:balance",
      ),
      text(
        footer,
        "margin-top:auto;font:450 21px/28px var(--font-mono);color:var(--muted-foreground)",
      ),
    );
    const CLEAR = "rgba(0, 0, 0, 0)";
    const isGrid = art.length > 1;

    const room = isGrid ? { height: 200, width: 206 } : { height: 450, width: 436 };

    const panel = document.createElement("div");
    panel.style.cssText = `width:540px;height:630px;flex:none;overflow:hidden;background:var(--muted);display:grid;${isGrid ? "padding:40px 28px;grid-template:repeat(2,1fr)/repeat(2,1fr)" : ""}`;

    const frameDrawing = ({ narrow, selector, subject }: Drawing) => {
      const source = document.querySelector<HTMLElement>(selector);

      if (source === null) {
        throw new Error(`Nothing on the page matches ${selector}`);
      }

      const figure = source.closest<HTMLElement>(".bento-figure");

      if (narrow) {
        if (figure === null) {
          throw new Error(`No catalogue figure contains ${selector}`);
        }

        figure.style.width = "342px";
      }

      // Tiles may shrink a drawing to fit; the image starts from its real size.
      source.style.zoom = "1";
      const box = source.getBoundingClientRect();

      const drawn = [...source.children].flatMap((part) =>
        part.matches(subject) ? [part.getBoundingClientRect()] : [],
      );

      if (drawn.length === 0) {
        throw new Error(`No ${subject} in ${selector} to frame`);
      }

      const left = Math.min(...drawn.map((part) => part.left));
      const right = Math.max(...drawn.map((part) => part.right));
      const top = Math.min(...drawn.map((part) => part.top));
      const bottom = Math.max(...drawn.map((part) => part.bottom));

      const scale = Math.min(room.width / (right - left), room.height / (bottom - top));

      // A drawing on its own ground, like Aperto's dark viewer, brings that ground with it.
      const ground = figure === null ? CLEAR : getComputedStyle(figure).backgroundColor;

      if (!isGrid && ground !== CLEAR) {
        panel.style.background = ground;
      }

      const clone = document.importNode(source, true);

      for (const part of [...clone.children].filter((child) => !child.matches(subject))) {
        part.remove();
      }

      for (const img of clone.querySelectorAll("img")) {
        img.loading = "eager";
      }

      clone.style.cssText = `position:absolute;left:${-(left - box.left)}px;top:${-(top - box.top)}px;width:${box.width}px;height:${box.height}px;overflow:visible;background:none`;
      const subjectBox = document.createElement("div");
      subjectBox.style.cssText = `position:relative;place-self:center;width:${right - left}px;height:${bottom - top}px;zoom:${scale}`;

      if (narrow) {
        subjectBox.style.containerType = "inline-size";
      }

      subjectBox.append(clone);

      return subjectBox;
    };

    panel.append(...art.map(frameDrawing));
    frame.append(copy, panel);
    document.body.append(frame);
  }, image);
  await page.waitForLoadState("networkidle");
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.querySelectorAll<HTMLImageElement>("[data-share-image] img")].map(
        async (img) => {
          await img.decode();
        },
      ),
    );
  });
  const folder = path.join(appDir, image.folder);
  await page.screenshot({
    clip: { ...SIZE, x: 0, y: 0 },
    path: path.join(folder, "opengraph-image.png"),
    scale: "css",
  });
  writeFileSync(
    path.join(folder, "opengraph-image.alt.txt"),
    `${image.title.replace(/\.$/u, "")}. ${image.line}`,
  );
  await page.evaluate(() => document.body.lastElementChild?.remove());
};

try {
  const page = await context.newPage();
  await page.goto(new URL("/components", base).href, {
    waitUntil: "networkidle",
  });

  const drawing = (slug: string): Drawing => ({
    narrow: NARROW.has(slug),
    selector: `.bento-tile[data-slug="${slug}"] .preview-stage`,
    subject: SUBJECTS.get(slug) ?? "*",
  });

  await capture(page, {
    art: CATALOGUE_SLUGS.map(drawing),
    folder: "components",
    footer: "patternmode.com/components",
    line: "Small React packages, each doing one job.",
    title: "Components",
  });

  for (const { name, packageName, relatedLine, slug } of catalogue) {
    // oxlint-disable-next-line eslint/no-await-in-loop -- the images take turns on one page
    await capture(page, {
      art: [drawing(slug)],
      folder: slug,
      footer: packageName,
      line: relatedLine,
      title: name,
    });
  }

  await page.goto(base, { waitUntil: "networkidle" });
  await capture(page, {
    art: [{ narrow: false, selector: ".hero-sheet", subject: "*" }],
    folder: ".",
    footer: "patternmode.com",
    line: "One theme and small React packages.",
    title: "A warm theme for shadcn, and the parts it doesn’t ship.",
  });
} finally {
  await browser.close();
}
