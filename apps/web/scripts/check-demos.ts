import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import { chromium, webkit } from "playwright";
import type { BrowserType, Page } from "playwright";

const [base] = globalThis.process.argv.slice(2);

if (base === undefined) {
  throw new Error("usage: node scripts/check-demos.ts <running site URL>");
}

const openDemo = async (page: Page, slug: string) => {
  await page.goto(`/${slug}`);
  await page.locator(".theme-toggle[aria-pressed]").waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
};

const checkSchedule = async (page: Page) => {
  await openDemo(page, "datagrid");
  const grid = page.locator(".datagrid-demo");
  // The table intentionally scrolls to Price. Item and Status must fit before a swipe.
  await page.waitForFunction(() => {
    const table = document.querySelector(".datagrid-demo");
    const status = table?.querySelector("thead th:nth-child(3)");

    return (
      table !== null &&
      status?.textContent?.includes("Status") === true &&
      status.getBoundingClientRect().right <= table.getBoundingClientRect().right + 1
    );
  });
  assert.equal(await grid.locator("tbody td:nth-child(2) button").count(), 0, "Item clipped");
  // On phones a pinned header scrolls with its column. Its handle must
  // stay anchored to that cell, even if the table itself is much wider.
  const itemResize = grid.getByRole("button", { name: "Resize Item column" });
  assert.equal(await itemResize.evaluate((el) => getComputedStyle(el).touchAction), "none");

  const handle = await itemResize.evaluate((button) => {
    const cell = button.closest("th");
    const bounds = button.getBoundingClientRect();

    return {
      cellEnd: cell?.getBoundingClientRect().right,
      end: bounds.right,
      width: bounds.width,
    };
  });

  assert.equal(handle.end, handle.cellEnd);
  assert.ok(handle.width >= 24, "Column resize target too narrow");
  const row = grid.getByRole("row").filter({ hasText: "Fumed oak console" });
  await row.getByRole("checkbox").tap();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    grid.getByRole("button", { name: "Export CSV" }).tap(),
  ]);

  const csv = await readFile(await download.path(), "utf-8");
  assert.equal(download.suggestedFilename(), "schedule.csv");
  assert.match(csv, /Fumed oak console/u);
  assert.equal(csv.trim().split("\n").length, 2, "Expected one header and one selected item");
  await grid.getByRole("button", { name: "Clear selection" }).tap();
  assert.equal(await row.getByRole("checkbox").getAttribute("aria-checked"), "false");

  const sample = page.locator("pre.code-block").first();
  await sample.scrollIntoViewIfNeeded();
  await sample.focus();
  assert.ok(await sample.evaluate((el) => el === document.activeElement), "Code sample skipped");
  // WebKit scrolls while the arrow key is down.
  await sample.press("ArrowRight", { delay: 130 });
  await page.waitForFunction(() => {
    const block = document.querySelector("pre.code-block");

    return block !== null && (block.scrollWidth <= block.clientWidth || block.scrollLeft > 0);
  });
};

const checkFilters = async (page: Page) => {
  await openDemo(page, "filters");
  const search = page.getByRole("searchbox", { name: "Search items" }).first();
  await page.keyboard.press("/");
  assert.ok(await search.evaluate((el) => document.activeElement === el));
  await search.fill("oak");
  await search.press("Enter");
  assert.equal(await search.inputValue(), "oak");
  await search.fill("");
  await search.press("Enter");
  await page.getByRole("button", { exact: true, name: "Filter" }).tap();
  await page.getByRole("option", { name: "Item Text" }).tap();
  const editor = page.getByRole("dialog", { name: "Edit Item filter" });
  await editor.getByRole("textbox").fill("oak");
  await page.getByRole("heading", { level: 1 }).tap();
  await editor.waitFor({ state: "hidden" });
  await page.getByRole("group", { name: "Item filter" }).getByText("oak").waitFor();
};

const checkImageRegion = async (page: Page) => {
  await openDemo(page, "imageregion");
  const demo = page.locator(".image-region-demo").first();
  const image = demo.getByRole("button");
  // A mouse drag still works if a site-wide button rule gives touch drags to the page.
  assert.equal(await image.evaluate((el) => getComputedStyle(el).touchAction), "pinch-zoom");
  const result = demo.locator(".image-region-readout");
  const original = await result.textContent();
  await image.scrollIntoViewIfNeeded();
  const box = await image.boundingBox();
  assert.ok(box);
  assert.equal(await demo.getByRole("slider").count(), 4);

  const cancelGesture = async (gesture: string, x: number, y: number) => {
    await page.mouse.move(box.x + box.width * x, box.y + box.height * y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.67, box.y + box.height * 0.75, {
      steps: 3,
    });
    await demo.locator(`[data-editing="${gesture}"]`).waitFor();
    assert.equal(await result.textContent(), original);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    assert.equal(await demo.locator("[data-editing]").count(), 0);
    assert.equal(await result.textContent(), original);
  };

  await cancelGesture("draw", 0.09, 0.12);
  await cancelGesture("move", 0.55, 0.36);
  await cancelGesture("resize", 0.313, 0.193);
  await page.mouse.move(box.x + 14, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 134, box.y + 22);
  await page.mouse.up();
  assert.equal(await result.textContent(), original, "A thin drag became a point");
  await image.tap({ position: { x: 60, y: 82 } });
  await result.getByText("Point").waitFor();
  await image.press("Enter");
  await result.getByText("632, 424").waitFor();
  await image.press("ArrowRight");
  await result.getByText("316, 212 · 632 × 424").waitFor();
  await image.press("Shift+ArrowRight");
  await result.getByText("442, 212 · 632 × 424").waitFor();
  const edge = demo.getByRole("slider", { name: "Left edge" });
  await edge.press("Home");
  await result.getByText("0, 212 · 1074 × 424").waitFor();
  await edge.press("Delete");
  await result.getByText("Whole photo").waitFor();
  assert.ok(await image.evaluate((el) => document.activeElement === el));
  await page.keyboard.press("ArrowLeft");
  await result.getByText("316, 212 · 632 × 424").waitFor();
};

const checkDivider = async (page: Page) => {
  await openDemo(page, "swatch");

  const divider = page
    .getByRole("slider", { name: "Adjust Evergreen and Saffron distribution" })
    .first();

  assert.equal(await divider.evaluate((el) => getComputedStyle(el).touchAction), "none");
  const start = await divider.getAttribute("aria-valuenow");
  assert.notEqual(start, null);
  await divider.scrollIntoViewIfNeeded();
  const box = await divider.boundingBox();
  assert.ok(box);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2, {
    steps: 3,
  });
  assert.notEqual(await divider.getAttribute("aria-valuenow"), start);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  assert.equal(await divider.getAttribute("aria-valuenow"), start);
  await divider.press("ArrowRight");
  const moved = await divider.getAttribute("aria-valuenow");
  assert.ok(Number(moved) > Number(start));
  await page.keyboard.down("ArrowLeft");
  await page.keyboard.press("Escape");
  await page.keyboard.up("ArrowLeft");
  assert.equal(await divider.getAttribute("aria-valuenow"), moved);

  // Shrink the middle colour. Each pin must still own its centre.
  await divider.press("End");

  const handles = page.locator(".patternmode-distribution-bar__track").first().getByRole("slider");

  assert.equal(await handles.count(), 2);
  assert.ok(
    await handles.evaluateAll((nodes) =>
      nodes.every((node) => {
        const rect = node.getBoundingClientRect();

        return (
          document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === node
        );
      }),
    ),
    "A neighbouring handle covered the divider",
  );
};

const checkSheet = async (page: Page) => {
  await openDemo(page, "stacksheet");
  const embedded = page.locator(".plate-actions");
  await embedded.waitFor();
  const opener = page.getByRole("button", { name: /^Default Side/u });
  await opener.tap();
  const drawer = page.locator(".stacksheet-panel");
  await drawer.waitFor();
  await page.keyboard.press("Escape");
  await drawer.waitFor({ state: "detached" });
  assert.ok(await embedded.isVisible(), "Escape also closed the embedded palette");

  await page.getByRole("button", { name: /^Nested/u }).tap();
  await page.getByRole("button", { name: "Push another" }).tap();

  const actions = page.locator(".stacksheet-panel[role=dialog] .sheet-action-row");

  await actions.getByRole("button", { name: "Back" }).waitFor();

  const heights = await actions
    .locator("button")
    .evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().height));

  assert.equal(heights.length, 2);
  assert.ok(
    heights.every((height) => height >= 44),
    "Nested sheet actions too small for touch",
  );
};

const checkTags = async (page: Page) => {
  await openDemo(page, "tags");

  const trigger = page.getByRole("button", {
    exact: true,
    name: "Project tags Accessible Keyboard first",
  });

  const field = trigger.locator("[data-wrap]");
  assert.ok(await field.evaluate((el) => el.scrollWidth <= el.clientWidth), "Tag clipped");

  const label = "A long custom label that exceeds the space available on a phone";

  await trigger.locator(".patternmode-tag-selector__chevron").tap();
  await page.getByRole("combobox", { name: "Search Project tags" }).fill(label);
  const create = page.getByRole("option").filter({ hasText: label });
  await create.waitFor();
  // Base UI repositions the wider popup on the frame after the label changes.
  await page.waitForFunction(() => {
    const bounds = document
      .querySelector("[data-slot=tag-selector-content]")
      ?.getBoundingClientRect();

    const root = document.documentElement;

    return (
      bounds !== undefined &&
      bounds.left >= 0 &&
      bounds.right <= root.clientWidth &&
      root.scrollWidth === root.clientWidth
    );
  });
  await create.tap();
  await page.keyboard.press("Escape");
  const demo = page.locator(".tags-demo");
  const selected = demo.locator("[data-wrap]");
  assert.ok(
    await selected.evaluate((el) => el.scrollWidth <= el.clientWidth),
    "Remove button clipped after creating a long tag",
  );
  const remove = demo.getByTitle(`Remove ${label}`);
  const bounds = await remove.boundingBox();
  assert.ok(bounds && bounds.width >= 44 && bounds.height >= 44, "Small touch target");
  await remove.tap();
  await trigger.waitFor();
};

const checkRename = async (page: Page) => {
  await openDemo(page, "verge");
  await page.getByRole("button", { name: "Rename Evergreen" }).tap();
  const name = page.getByRole("textbox", { name: "Colour name" });
  await name.fill("Pine");
  await page.getByRole("button", { name: "Save name" }).tap();
  await page.getByRole("button", { name: "Rename Pine" }).waitFor();
  assert.equal(await name.count(), 0, "Save reopened the input");
};

const checkCatalogue = async (page: Page) => {
  await openDemo(page, "components");

  const tracks = async () =>
    await page.locator('[data-slug="status"] svg:has(path) circle').evaluateAll((circles) =>
      circles.map((circle) => {
        const { fill, stroke } = getComputedStyle(circle);

        return fill === "none" ? stroke : fill;
      }),
    );

  const light = await tracks();
  await page.getByRole("button", { name: "Dark theme" }).tap();
  await page.locator("html.dark").waitFor();
  const dark = await tracks();
  assert.ok(
    dark.length === light.length &&
      dark.length > 0 &&
      dark.every((track, index) => track !== light[index]),
    "Status kept a light track",
  );

  // Follow the catalogue links. A full document navigation here can
  // interrupt WebKit's prefetch of the very pages we're checking.
  await page.locator('[data-slug="status"] .bento-name').tap();
  await page.waitForURL("/status");
  await page.getByRole("heading", { exact: true, level: 1, name: "Status" }).waitFor();
  await page.goBack();
  await page.waitForURL("/components");
  await page.locator("html.dark").waitFor();

  await page.setViewportSize({ height: 960, width: 1440 });
  const drawing = page.locator('[data-slug="scrollframe"] .preview-stage');

  const [label, arrow] = await Promise.all([
    drawing.getByText("Image opened").boundingBox(),
    drawing.locator("span:has(> svg)").boundingBox(),
  ]);

  assert.ok(
    label && arrow && label.y + label.height <= arrow.y,
    "ScrollFrame arrow overlaps a row",
  );
};

const checkDeckRelease = async (page: Page, distanceInCards: number) => {
  const active = page.locator('.deck-demo .deck-card[data-active="true"]');
  await active.scrollIntoViewIfNeeded();
  const card = await active.elementHandle();
  const box = await card.boundingBox();
  assert.ok(box);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const distance = box.width * distanceInCards;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + distance, y, { steps: 8 });
  await page.waitForFunction(
    ({ el, target }) => Math.abs(new DOMMatrix(getComputedStyle(el).transform).m41 - target) <= 1,
    { el: card, target: distance * 0.9 },
  );

  // Start at pointer-up so the first sample after it is the release frame,
  // independent of how long the test runner took to let go.
  const recording = await card.evaluateHandle((el) => {
    const demo = el.closest(".deck-demo");
    const arrows = demo?.querySelector(".deck-arrows");

    if (!demo || !arrows) {
      throw new Error("Missing Deck controls");
    }

    const controls = arrows.getBoundingClientRect();
    const shadow = getComputedStyle(el).boxShadow;
    const positions: number[] = [];
    const glitches = { lostShadow: false, overlapsControls: false };

    const record = () => {
      if (el.isConnected) {
        const style = getComputedStyle(el);
        positions.push(new DOMMatrix(style.transform).m41);
        glitches.lostShadow ||= style.boxShadow !== shadow;

        const back = demo.querySelector('.deck-card[data-depth="2"]')?.getBoundingClientRect();

        if (back && back.right > controls.left && back.left < controls.right) {
          glitches.overlapsControls ||= back.bottom > controls.top;
        }

        requestAnimationFrame(record);
      }
    };

    window.addEventListener("pointerup", record, { capture: true, once: true });

    return { glitches, positions };
  });

  await page.mouse.up();
  await card.waitForElementState("hidden");
  const { glitches, positions } = await recording.jsonValue();
  await recording.dispose();
  assert.deepEqual(glitches, { lostShadow: false, overlapsControls: false });
  assert.ok(positions.length > 0);

  const reduced = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);

  if (!reduced && Math.abs(distanceInCards) < 1) {
    const [release, first] = positions;
    assert.ok(release !== undefined && first !== undefined);
    assert.ok((first - release) * Math.sign(distance) > 0, "Accepted swipe paused on release");
  }

  let furthest = 0;

  for (const position of positions) {
    const offset = position * Math.sign(distance);
    assert.ok(offset >= furthest - 1, "Accepted swipe moved back after release");
    furthest = Math.max(furthest, offset);
  }
};

const checkDeck = async (page: Page) => {
  await page.setViewportSize({ height: 740, width: 320 });
  await openDemo(page, "deck");
  const demo = page.locator(".deck-demo");
  const slider = demo.getByRole("slider");
  const active = demo.locator('.deck-card[data-active="true"]');
  const announcement = demo.locator('[aria-live="polite"]');

  // The page requests reduced motion. Keep the resting layers and change cards in place.
  const checkStack = async () => {
    const cards = await demo.locator(".deck-card").evaluateAll((nodes) =>
      nodes.map((node) => {
        const { bottom, width } = node.getBoundingClientRect();

        return { bottom, opacity: getComputedStyle(node).opacity, width };
      }),
    );

    assert.equal(cards.length, 3);
    const [front, middle, back] = cards;
    assert.ok(front && middle && back);
    assert.ok(front.bottom < middle.bottom && middle.bottom < back.bottom);
    assert.ok(front.width > middle.width && middle.width > back.width);
    assert.ok(cards.every((card) => card.opacity === "1"));
  };

  await checkStack();
  await slider.press("ArrowLeft");
  assert.equal(await active.count(), 1, "The old card stayed active during exit");
  assert.equal(await slider.getAttribute("aria-valuetext"), "Light study, 2 of 6");
  assert.equal(await announcement.textContent(), "");
  await checkStack();
  await demo.getByRole("button", { name: "Previous card" }).tap();
  assert.equal(await announcement.textContent(), "Earth corridor, 1 of 6");
  await slider.press("ArrowRight");
  assert.equal(await announcement.textContent(), "");
  assert.equal(await active.getAttribute("aria-label"), "Light study");

  // Drag a promoted card after the originally mounted front card has gone.
  await demo.locator(".deck-card").nth(3).waitFor({ state: "detached" });
  await checkDeckRelease(page, 0.5);
  await active.filter({ hasText: "Rammed light" }).waitFor();
  assert.equal(await slider.getAttribute("aria-valuetext"), "Rammed light, 3 of 6");

  // A card can reach the front before its background caption delay expires.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await openDemo(page, "deck");
  await checkDeckRelease(page, 0.5);
  assert.equal(await active.getAttribute("aria-label"), "Light study");

  const leaving = demo.locator('.deck-card[data-depth="0"][data-active="false"]:visible');

  const advance = async (key: string) => {
    const previous = await active.getAttribute("aria-label");
    await slider.press(key);
    assert.equal(await active.count(), 1);
    assert.ok(await active.locator(".deck-card-title").isVisible());
    assert.equal(await leaving.count(), 1, "Departing cards piled up during rapid presses");
    assert.equal(await leaving.getAttribute("aria-label"), previous);
  };

  await advance("ArrowLeft");
  await advance("ArrowRight");
  await advance("ArrowLeft");
  await page.setViewportSize({ height: 960, width: 1440 });
  await advance("ArrowRight");
  await advance("ArrowRight");
  // A drag can pass the usual exit position on a wide screen.
  await leaving.first().waitFor({ state: "detached" });
  await checkDeckRelease(page, -1.6);
};

const checkPhotoStripFromCatalogue = async (page: Page) => {
  // At desktop width one page step reaches either end of the photo strip.
  await page.locator('[data-slug="scrollframe"] .bento-name').tap();
  await page.waitForURL("/scrollframe");
  await page.getByRole("heading", { exact: true, level: 1, name: "ScrollFrame" }).waitFor();
  const strip = page.locator(".scrollframe-demo-strip");
  const viewport = strip.locator("[data-slot=scrollframe-viewport]");
  await strip.locator("[data-edge=start][data-hidden=false]").waitFor({ state: "attached" });

  const offset = await viewport.evaluate(
    (el) => el.scrollLeft - (el.scrollWidth - el.clientWidth) / 2,
  );

  assert.ok(Math.abs(offset) <= 1, "Photographs must start midway between both edges");
  const previous = strip.locator("[data-direction=start]");
  const next = strip.locator("[data-direction=end]");
  assert.ok(await previous.isEnabled());
  assert.ok(await next.isEnabled());
  await next.tap();
  await strip.locator("[data-edge=end][data-hidden=true]").waitFor({ state: "attached" });
  assert.ok(await next.isDisabled());
  await previous.tap();
  await strip.locator("[data-edge=start][data-hidden=true]").waitFor({ state: "attached" });
  assert.ok(await previous.isDisabled());
};

const checkDemos = async (engine: BrowserType) => {
  const browser = await engine.launch();

  try {
    const page = await browser.newPage({
      baseURL: base,
      colorScheme: "light",
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
      viewport: { height: 740, width: 320 },
    });

    page.setDefaultTimeout(8000);
    const errors: Error[] = [];
    page.on("pageerror", (error) => {
      errors.push(error);
    });
    await checkSchedule(page);
    await checkFilters(page);
    await checkImageRegion(page);
    await checkDivider(page);
    await checkSheet(page);
    await checkTags(page);
    await checkRename(page);
    await checkCatalogue(page);
    await checkPhotoStripFromCatalogue(page);
    await checkDeck(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
};

await checkDemos(chromium);

await checkDemos(webkit);
