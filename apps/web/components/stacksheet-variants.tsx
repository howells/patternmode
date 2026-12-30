"use client";

import { createStacksheet, Sheet } from "@patternmode/stacksheet";
import type { StacksheetConfig } from "@patternmode/stacksheet";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { SheetStage } from "@/components/sheet-stage";
import { VariantCell, VariantsBlock } from "@/components/variant-cells";

import "@patternmode/stacksheet/styles.css";
import "./stacksheet-demo.css";

/*
 * Each cell is a real Stacksheet held open inside its own box, drawn small:
 * the widths and snap heights are in px for a 328 by 160 cell, so the code
 * under each cell names the prop and the sheet shows what it does.
 */

/** A sheet drawn small: the colour it opened on, then its title and a fact. */
const SideContent = () => (
  <div className="cell-sheet">
    <span className="cell-colour" />
    <span className="cell-bar w-14" />
    <span className="cell-bar w-10" />
  </div>
);

/** A bottom sheet drawn small: the handle, the palette, a line of text. */
const PaletteRow = () => (
  <div className="cell-sheet cell-sheet-row">
    {["#315c4b", "#d9a441", "#9b3d32"].map((colour) => (
      <span className="cell-dot" key={colour} style={{ background: colour }} />
    ))}
    <span className="cell-bar ml-1 w-16" />
  </div>
);

const BottomContent = () => (
  <>
    <Sheet.Handle />
    <PaletteRow />
  </>
);

const Fitted = () => (
  <>
    <Sheet.Handle />
    <PaletteRow />
    <div className="cell-bars">
      <span className="w-[120px]" />
      <span className="w-20" />
    </div>
  </>
);

/** Guides at the two lower snap heights, inside the sheet so they rise with it. */
const Guides = () => (
  <>
    <Sheet.Handle />
    <PaletteRow />
    <span className="cell-guide bottom-[78px]" />
    <span className="cell-guide bottom-11" />
  </>
);

/** The page the sheet opens over: two lines of text at its top. */
const PageLines = ({ end = false }: { end?: boolean }) => (
  <>
    <span className={`cell-line top-5 w-[110px] ${end ? "cell-line-end" : ""}`} />
    <span className={`cell-line top-9 w-20 ${end ? "cell-line-end" : ""}`} />
  </>
);

type Content = () => ReactNode;

const cell = (
  config: StacksheetConfig,
  Content: Content,
  inset: [number, number, number, number],
  panelClass: string,
) => {
  const { StacksheetProvider, store } = createStacksheet({
    closeOnEscape: false,
    dismissible: false,
    maxWidth: "100%",
    modal: false,
    spring: "subtle",
    ...config,
  });

  const Cell = ({ children }: { children?: ReactNode }) => {
    const [stage, setStage] = useState<HTMLDivElement | null>(null);
    useEffect(() => {
      store.getState().open(Content, {});
    }, []);

    return (
      <StacksheetProvider classNames={{ panel: panelClass }} container={stage} layout="composable">
        <SheetStage className="cell-stage" containerRef={setStage} inset={inset} radius={12}>
          {children}
        </SheetStage>
      </StacksheetProvider>
    );
  };

  return Cell;
};

const SIDE_INSET: [number, number, number, number] = [10, 10, 10, 10];
const BOTTOM_INSET: [number, number, number, number] = [10, 10, 0, 10];

const RightSide = cell({ side: "right", width: 92 }, SideContent, SIDE_INSET, "cell-panel");

const LeftSide = cell({ side: "left", width: 92 }, SideContent, SIDE_INSET, "cell-panel");

const BottomSheet = cell(
  { side: "bottom", snapPoints: [96] },
  BottomContent,
  BOTTOM_INSET,
  "cell-panel cell-panel-bottom",
);

const SnapPoints = cell(
  { side: "bottom", snapPoints: [44, 78, 120] },
  Guides,
  BOTTOM_INSET,
  "cell-panel cell-panel-bottom",
);

const FittedHeight = cell(
  { height: "fit", side: "bottom" },
  Fitted,
  BOTTOM_INSET,
  "cell-panel cell-panel-bottom",
);

const NonModal = cell({ side: "right", width: 92 }, SideContent, SIDE_INSET, "cell-panel");

export const StacksheetVariants = () => (
  <VariantsBlock
    id="variants-title"
    lead="Set once on the provider, or per sheet when you open it."
  >
    <VariantCell code='side: "right", width: 420' name="Right side">
      <RightSide>
        <PageLines />
      </RightSide>
    </VariantCell>
    <VariantCell code='side: "left"' name="Left side">
      <LeftSide>
        <PageLines end />
      </LeftSide>
    </VariantCell>
    <VariantCell code='side: "bottom"' name="Bottom sheet">
      <BottomSheet>
        <PageLines />
      </BottomSheet>
    </VariantCell>
    <VariantCell code="snapPoints: [0.4, 0.75]" name="Snap points">
      <SnapPoints>
        <PageLines />
      </SnapPoints>
    </VariantCell>
    <VariantCell code='height: "fit"' name="Fitted height">
      <FittedHeight>
        <PageLines />
      </FittedHeight>
    </VariantCell>
    <VariantCell code="modal: false, showOverlay: false" name="Non-modal">
      <NonModal>
        <PageLines />
      </NonModal>
    </VariantCell>
  </VariantsBlock>
);
