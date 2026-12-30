import Image from "next/image";

import { BriolettePreview } from "./briolette-preview";
import { ImageRegionPreview } from "./image-region-preview";

/*
 * Drawings of each component for the Home catalogue, taken from the accepted
 * Paper tiles. They are pictures, not demos: every one is aria-hidden and the
 * tile's link carries the name. The working component is one click away.
 *
 * Each figure is a size container. The unprefixed classes are the full drawing;
 * the @max-[…] ones redraw it for a narrower tile, at its real size.
 */

const EVERGREEN = "#315C4B";
const SAFFRON = "#D9A441";
const OXBLOOD = "#9B3D32";
const LINEN = "#E8DCC4";
const STATUS_GREY = "oklch(56.2% 0.012 95.3)";
const STATUS_MINT = "oklch(90% 0.020 162)";
const STATUS_TRACK = `light-dark(${STATUS_MINT}, var(--border))`;
const ZERO_EDGE = `light-dark(transparent, ${STATUS_GREY})`;
const ZERO_RING = `light-dark(${STATUS_MINT}, ${STATUS_GREY})`;

const Photo = ({ className, sizes, src }: { className?: string; sizes: string; src: string }) => (
  <Image alt="" className={className} height={848} sizes={sizes} src={src} width={1264} />
);

const Chevron = ({
  direction,
  stroke,
}: {
  direction: "down" | "left" | "right";
  stroke: string;
}) => {
  const d = {
    down: "M3 6l5 5 5-5",
    left: "M10 3L5 8l5 5",
    right: "M6 3l5 5-5 5",
  }[direction];

  return (
    <svg aria-hidden="true" fill="none" height="12" viewBox="0 0 16 16" width="12">
      <path d={d} stroke={stroke} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
};

const Cross = ({ size = 14, stroke }: { size?: number; stroke: string }) => (
  <svg aria-hidden="true" fill="none" height={size} viewBox="0 0 16 16" width={size}>
    <path d="M4 4l8 8M12 4l-8 8" stroke={stroke} strokeLinecap="round" strokeWidth="1.5" />
  </svg>
);

const StacksheetPreview = () => (
  <div className="preview-stage relative overflow-hidden">
    <div className="absolute top-8 left-8 flex w-105 max-w-[45%] flex-col gap-2.5 @max-[400px]:hidden">
      <span className="rounded-fixture-bar bg-fixture-line-strong h-2.5 w-30" />
      <span className="rounded-fixture-bar bg-fixture-line h-2 w-70 max-w-full" />
      <span className="rounded-fixture-bar bg-fixture-line h-2 w-60 max-w-full" />
    </div>
    <span className="bg-fixture-scrim absolute inset-0" />
    <span className="border-border bg-card absolute top-11 right-24 size-75 rounded-xl border opacity-70 @max-[400px]:right-13 @max-[400px]:w-[calc(100%-72px)]" />
    <span className="border-border bg-card shadow-fixture-sheet absolute top-8 right-15 size-75 rounded-xl border @max-[400px]:right-9 @max-[400px]:w-[calc(100%-72px)]" />
    <div className="border-border bg-card shadow-fixture-sheet-top absolute top-5 right-6 flex size-75 flex-col rounded-xl border @max-[400px]:right-5 @max-[400px]:w-[calc(100%-72px)]">
      <div className="border-border flex h-11 shrink-0 items-center justify-between border-b pr-3 pl-2">
        <span className="type-body flex items-center gap-1.5">
          <Chevron direction="left" stroke="var(--foreground)" />
          Sample order
        </span>
        <Cross stroke="var(--muted-foreground)" />
      </div>
      <div className="flex flex-col gap-3.5 p-4">
        <span className="type-figure">18.90</span>
        <span className="flex flex-col">
          <span className="border-border type-body flex h-8 items-center justify-between border-b">
            <span className="text-muted-foreground">Swatches</span>6
          </span>
          <span className="border-border type-body flex h-8 items-center justify-between border-b">
            <span className="text-muted-foreground">Shipped</span>28 Oct
          </span>
        </span>
      </div>
    </div>
  </div>
);

const ring = "shadow-fixture-ring";

const SwatchPreview = () => (
  <div className="preview-stage flex flex-col items-center justify-center gap-7">
    <div className="flex items-center gap-2.5">
      <span
        className={`size-10 rounded-full @max-[264px]:size-7 ${ring}`}
        style={{ background: EVERGREEN }}
      />
      <span
        className="size-10 rounded-full @max-[264px]:size-7"
        style={{
          background: SAFFRON,
          boxShadow:
            "inset 0 0 0 1px #00000014, 0 0 0 2px var(--muted), 0 0 0 3.5px var(--foreground)",
        }}
      />
      <span
        className={`size-10 rounded-full @max-[264px]:size-7 ${ring}`}
        style={{
          background: `linear-gradient(in oklab 135deg, ${LINEN}, ${OXBLOOD})`,
        }}
      />
      <span
        className="relative size-10 overflow-hidden rounded-full @max-[264px]:hidden"
        style={{
          background:
            "repeating-conic-gradient(rgb(229 226 218) 0% 25%, #fff 0% 50%) 0 0 / 10px 10px",
        }}
      >
        <span className="bg-fixture-evergreen-wash absolute inset-0" />
      </span>
      <span
        className={`bg-fixture-sage-muted relative size-10 rounded-full opacity-45 @max-[264px]:hidden ${ring}`}
      >
        <svg className="absolute inset-0" height="40" viewBox="0 0 40 40" width="40">
          <path d="M10 30L30 10" stroke="#23231F" strokeLinecap="round" strokeWidth="1.5" />
        </svg>
      </span>
    </div>
    <span
      className={`flex h-10 w-42 overflow-hidden rounded-full @max-[264px]:h-6 @max-[264px]:w-21 ${ring}`}
    >
      <span className="h-full w-[60%]" style={{ background: EVERGREEN }} />
      <span className="bg-fixture-sage h-full w-[40%]" />
    </span>
  </div>
);

const SCROLL_ROWS: [string, string][] = [
  ["Pushed sheet", "09:41"],
  ["Palette saved", "09:38"],
  ["Tag added", "09:12"],
  ["Image opened", "08:57"],
];

const ScrollFramePreview = () => (
  <div className="preview-stage flex items-center justify-center @max-[264px]:px-3">
    <div className="border-border bg-card relative flex h-42.5 w-58 flex-col overflow-hidden rounded-lg border px-3.5 @max-[264px]:h-28.5 @max-[264px]:w-full @max-[264px]:px-2">
      {SCROLL_ROWS.map(([label, time], index) => (
        <span
          className={`type-body @max-[264px]:type-label flex h-8 shrink-0 items-center justify-between @max-[264px]:h-7 @max-[264px]:nth-3:border-b-0 @max-[264px]:nth-4:hidden ${index < SCROLL_ROWS.length - 1 ? "border-border border-b" : ""}`}
          key={label}
        >
          {label}
          <span className="type-body text-muted-foreground @max-[264px]:hidden">{time}</span>
        </span>
      ))}
      <span className="from-fixture-clear to-card absolute bottom-0 left-0 h-18 w-full bg-linear-to-b @max-[264px]:h-14" />
      <span className="border-border bg-card shadow-fixture-control absolute bottom-1.25 left-1/2 flex size-7.5 -translate-x-1/2 items-center justify-center rounded-full border @max-[264px]:bottom-1.5 @max-[264px]:size-6">
        <Chevron direction="down" stroke="var(--foreground)" />
      </span>
    </div>
  </div>
);

const ThumbnailPreview = () => (
  <div className="preview-stage flex flex-col items-center justify-center gap-5 @max-[264px]:gap-2 @max-[264px]:px-3">
    <span className="shadow-fixture-photo relative h-34.25 w-51 shrink-0 overflow-hidden rounded-lg @max-[264px]:aspect-3/2 @max-[264px]:h-auto @max-[264px]:w-[min(100%,calc((100cqh-56px)*1.5))]">
      <Photo className="size-full object-cover" sizes="204px" src="/media/light-study.jpg" />
      <span className="shadow-fixture-edge absolute inset-0 rounded-lg" />
    </span>
    <span className="flex gap-2">
      {["/media/earth-corridor.jpg", "/media/warm-chamber.jpg", "/media/rammed-light.jpg"].map(
        (src) => (
          <span
            className="relative size-8 overflow-hidden rounded-md @max-[264px]:size-6"
            key={src}
          >
            <Photo className="size-full object-cover" sizes="32px" src={src} />
            <span className="shadow-fixture-edge absolute inset-0 rounded-md" />
          </span>
        ),
      )}
    </span>
  </div>
);

const VERGE_ROWS = [
  { color: EVERGREEN, name: "Evergreen" },
  { active: true, color: SAFFRON, name: "Saffron" },
  { color: OXBLOOD, name: "Oxblood" },
];

const VergePreview = () => (
  <div className="preview-stage flex items-center justify-center @max-[264px]:px-3">
    <div className="border-border bg-card flex w-62 flex-col rounded-lg border p-1 @max-[264px]:w-full @max-[264px]:p-0.5">
      {VERGE_ROWS.map((row) => (
        <span
          className={`type-body @max-[264px]:type-label flex h-10 items-center gap-2.5 rounded-md pr-1 pl-2.5 @max-[264px]:h-8 @max-[264px]:gap-1.5 @max-[264px]:pr-0.5 @max-[264px]:pl-1.5 ${row.active === true ? "bg-muted" : ""}`}
          key={row.name}
        >
          <span
            className="size-4 shrink-0 rounded-full @max-[264px]:size-3"
            style={{ background: row.color }}
          />
          <span className="grow">{row.name}</span>
          <span className="flex h-8 w-16 shrink-0 justify-end @max-[264px]:h-6 @max-[264px]:w-auto">
            {row.active === true ? (
              <>
                <span className="flex size-8 items-center justify-center @max-[264px]:hidden">
                  <svg fill="none" height="14" viewBox="0 0 16 16" width="14">
                    <path
                      d="M11 2.5l2.5 2.5L6 12.5H3.5V10z"
                      stroke="var(--foreground)"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.5"
                    />
                  </svg>
                </span>
                <span className="flex size-8 items-center justify-center @max-[264px]:h-6 @max-[264px]:w-5">
                  <svg height="14" viewBox="0 0 16 16" width="14">
                    <circle cx="3.5" cy="8" fill="var(--foreground)" r="1.25" />
                    <circle cx="8" cy="8" fill="var(--foreground)" r="1.25" />
                    <circle cx="12.5" cy="8" fill="var(--foreground)" r="1.25" />
                  </svg>
                </span>
              </>
            ) : null}
          </span>
        </span>
      ))}
    </div>
  </div>
);

/* A narrow tile has room for four marks: it drops the empty and three-quarter steps. */
const statusRow =
  "flex gap-3 *:size-7 @max-[264px]:gap-2 @max-[264px]:*:size-5 @max-[264px]:*:nth-2:hidden @max-[264px]:*:nth-5:hidden";

const NOT_KNOWN = (
  <svg height="28" viewBox="0 0 28 28" width="28">
    <circle
      cx="14"
      cy="14"
      fill="none"
      r="11.5"
      stroke={STATUS_GREY}
      strokeDasharray="2.5 3"
      strokeWidth="1.5"
    />
  </svg>
);

const FILLED_PATHS = [
  "M14 14L14 2A12 12 0 0 1 26 14Z",
  "M14 2A12 12 0 0 1 14 26Z",
  "M14 14L14 2A12 12 0 1 1 2 14Z",
];

const RING_PATHS = ["M14 3A11 11 0 0 1 25 14", "M14 3A11 11 0 0 1 14 25", "M14 3A11 11 0 1 1 3 14"];

const StatusPreview = () => (
  <div className="preview-stage flex flex-col items-center justify-center gap-5">
    <span className={statusRow}>
      {NOT_KNOWN}
      <svg height="28" viewBox="0 0 28 28" width="28">
        <circle cx="14" cy="14" fill={STATUS_TRACK} r="12" />
        <circle cx="14" cy="14" fill="none" r="11.25" stroke={ZERO_EDGE} strokeWidth="1.5" />
      </svg>
      {FILLED_PATHS.map((d) => (
        <svg height="28" key={d} viewBox="0 0 28 28" width="28">
          <circle cx="14" cy="14" fill={STATUS_TRACK} r="12" />
          <path d={d} fill="var(--ring)" />
        </svg>
      ))}
      <svg height="28" viewBox="0 0 28 28" width="28">
        <circle cx="14" cy="14" fill="var(--ring)" r="12" />
      </svg>
    </span>
    <span className={statusRow}>
      {NOT_KNOWN}
      <svg fill="none" height="28" viewBox="0 0 28 28" width="28">
        <circle cx="14" cy="14" r="11" stroke={ZERO_RING} strokeWidth="2" />
      </svg>
      {RING_PATHS.map((d) => (
        <svg fill="none" height="28" key={d} viewBox="0 0 28 28" width="28">
          <circle cx="14" cy="14" r="11" stroke={STATUS_TRACK} strokeWidth="2" />
          <path d={d} stroke="var(--ring)" strokeLinecap="round" strokeWidth="2" />
        </svg>
      ))}
      <svg fill="none" height="28" viewBox="0 0 28 28" width="28">
        <circle cx="14" cy="14" r="11" stroke="var(--ring)" strokeWidth="2" />
      </svg>
    </span>
    <span className="type-body text-muted-foreground @max-[264px]:type-label flex w-57 justify-between @max-[264px]:w-26">
      <span>Not known</span>
      <span>Done</span>
    </span>
  </div>
);

const DeckPreview = () => (
  <div className="preview-stage relative overflow-hidden">
    <span className="rounded-fixture-card shadow-fixture-card-back absolute top-7.5 left-1/2 h-42.5 w-35 -translate-x-1/2 overflow-hidden opacity-55 @max-[264px]:top-2.5 @max-[264px]:-bottom-3 @max-[264px]:h-auto @max-[264px]:w-[56%]">
      <Photo className="size-full object-cover" sizes="140px" src="/media/slit-window.jpg" />
    </span>
    <span className="rounded-fixture-card shadow-fixture-photo absolute top-10.5 left-1/2 h-44 w-40 -translate-x-1/2 overflow-hidden opacity-80 @max-[264px]:top-5.5 @max-[264px]:-bottom-3 @max-[264px]:h-auto @max-[264px]:w-[64%]">
      <Photo className="size-full object-cover" sizes="160px" src="/media/concrete-room.jpg" />
    </span>
    <span className="rounded-fixture-card shadow-fixture-card-front absolute top-14 left-1/2 size-45 -translate-x-1/2 overflow-hidden @max-[264px]:top-9 @max-[264px]:-bottom-3 @max-[264px]:h-auto @max-[264px]:w-[72%]">
      <Photo className="size-full object-cover" sizes="180px" src="/media/warm-chamber.jpg" />
    </span>
  </div>
);

const ParquetPreview = () => (
  <div className="preview-stage flex items-center justify-center @max-[264px]:px-3">
    <span className="flex h-44 w-62 gap-0.75 overflow-hidden rounded-lg @max-[264px]:h-28 @max-[264px]:w-full">
      <span
        className="flex w-25.75 shrink-0 items-end p-2.5 @max-[264px]:w-[42%] @max-[264px]:p-2"
        style={{ background: EVERGREEN }}
      >
        <span className="type-body text-fixture-on-dark @max-[264px]:type-label">
          <span className="@max-[264px]:hidden">Evergreen </span>42%
        </span>
      </span>
      <span className="flex grow flex-col gap-0.75">
        <span className="h-21 shrink-0 @max-[264px]:h-[48%]" style={{ background: SAFFRON }} />
        <span className="flex grow gap-0.75">
          <span className="w-21 shrink-0 @max-[264px]:w-[59%]" style={{ background: OXBLOOD }} />
          <span className="grow" style={{ background: LINEN }} />
        </span>
      </span>
    </span>
  </div>
);

const HaloPreview = () => (
  <div className="preview-stage flex flex-col items-center justify-center gap-1.5">
    <span
      className={`relative size-32 shrink-0 overflow-hidden rounded-full @max-[264px]:size-[min(clamp(96px,52cqw,120px),calc(100cqh-56px))] ${ring}`}
      style={{
        backgroundImage:
          "linear-gradient(in oklab 0deg, #000 0%, #0000 50%, #fff0 50%, #fff 100%), linear-gradient(in oklab 90deg, #808080 0%, #FF4400 100%)",
      }}
    >
      <span className="bg-fixture-halo shadow-fixture-halo-thumb absolute top-[calc(33.1%-11px)] left-[calc(48.6%-11px)] size-5.5 rounded-full @max-[264px]:top-[calc(33.1%-9px)] @max-[264px]:left-[calc(48.6%-9px)] @max-[264px]:size-4.5" />
    </span>
    <svg
      className="@max-[264px]:h-auto @max-[264px]:w-[min(clamp(96px,52cqw,120px),calc(100cqh-56px))]"
      height="26"
      viewBox="0 0 148 30"
      width="128"
    >
      <defs>
        <linearGradient
          gradientUnits="userSpaceOnUse"
          id="halo-preview-hue"
          x1="0"
          x2="148"
          y1="0"
          y2="0"
        >
          <stop offset="0" stopColor="hsl(0 80% 55%)" />
          <stop offset="0.17" stopColor="hsl(60 80% 55%)" />
          <stop offset="0.33" stopColor="hsl(120 60% 45%)" />
          <stop offset="0.5" stopColor="hsl(180 60% 45%)" />
          <stop offset="0.67" stopColor="hsl(240 60% 60%)" />
          <stop offset="0.83" stopColor="hsl(300 60% 55%)" />
          <stop offset="1" stopColor="hsl(360 80% 55%)" />
        </linearGradient>
      </defs>
      <path
        d="M10 6 Q74 34 138 6"
        fill="none"
        stroke="url(#halo-preview-hue)"
        strokeLinecap="round"
        strokeWidth="8"
      />
      <circle cx="17" cy="9.2" fill="hsl(16 80% 55%)" r="6" stroke="#fff" strokeWidth="2.5" />
    </svg>
    <span className="type-row type-mono text-muted-foreground @max-[264px]:type-label">
      #D69E8A
    </span>
  </div>
);

const glassThumb =
  "absolute top-1 size-6 rounded-full bg-fixture-glass shadow-fixture-glass-thumb @max-[264px]:top-0.75 @max-[264px]:size-3.5";

const channelLabel = "flex items-baseline justify-between type-body @max-[264px]:type-label";

const channelValue = "type-row type-mono text-muted-foreground @max-[264px]:type-label";

const channelTrack = `relative h-8 rounded-full @max-[264px]:h-5 ${ring}`;

const ChannelPreview = () => (
  <div className="preview-stage flex flex-col justify-center gap-5.5 px-10 @max-[264px]:gap-4 @max-[264px]:px-3">
    <span className="flex flex-col gap-2">
      <span className={channelLabel}>
        Lightness<span className={channelValue}>62</span>
      </span>
      <span
        className={channelTrack}
        style={{
          backgroundImage: `linear-gradient(in oklab 90deg, #111110, ${EVERGREEN}, #F4F7F5)`,
        }}
      >
        <span className={`${glassThumb} left-[calc(62%-12px)] @max-[264px]:left-[calc(62%-7px)]`} />
      </span>
    </span>
    <span className="flex flex-col gap-2">
      <span className={channelLabel}>
        Chroma<span className={channelValue}>20–70</span>
      </span>
      <span
        className={channelTrack}
        style={{
          backgroundImage: `linear-gradient(in oklab 90deg, #8F8D86, ${SAFFRON})`,
        }}
      >
        <span className={`${glassThumb} left-[calc(20%-4px)] @max-[264px]:left-[calc(20%-2px)]`} />
        <span
          className={`${glassThumb} left-[calc(70%-20px)] @max-[264px]:left-[calc(70%-12px)]`}
        />
      </span>
    </span>
  </div>
);

const roundButton =
  "absolute flex size-7 items-center justify-center rounded-full bg-fixture-dark-control";

const arrowButton = `${roundButton} top-26 @max-[264px]:hidden`;

const ApertoPreview = () => (
  <div className="preview-stage relative flex flex-col items-center justify-center gap-3 @max-[264px]:gap-2 @max-[264px]:px-3">
    <span className="h-40.25 w-60 shrink-0 overflow-hidden rounded-md @max-[264px]:aspect-3/2 @max-[264px]:h-auto @max-[264px]:w-[min(100%,calc((100cqh-48px)*1.5))]">
      <Photo className="size-full object-cover" sizes="240px" src="/media/slit-window.jpg" />
    </span>
    <span className="type-body @max-[264px]:type-label flex w-60 justify-between @max-[264px]:w-[min(100%,calc((100cqh-48px)*1.5))]">
      <span className="text-fixture-dark-text">Slit window</span>
      <span className="text-fixture-dark-muted">3 of 6</span>
    </span>
    <span className={`${arrowButton} left-3.5`}>
      <Chevron direction="left" stroke="#fff" />
    </span>
    <span className={`${arrowButton} right-3.5`}>
      <Chevron direction="right" stroke="#fff" />
    </span>
    <span
      className={`${roundButton} top-3.5 right-3.5 @max-[264px]:top-1.5 @max-[264px]:right-1.5 @max-[264px]:size-6`}
    >
      <Cross size={12} stroke="#fff" />
    </span>
  </div>
);

const TagsPreview = () => (
  <div className="preview-stage flex justify-center pt-10">
    <span className="flex w-85 max-w-[calc(100%-2rem)] flex-col gap-1.5">
      <span className="border-ring bg-card shadow-fixture-focus flex h-10 items-center gap-1.5 rounded-lg border px-1.5">
        {["Accessible", "Keyboard first"].map((tag) => (
          <span
            className="bg-muted type-body flex h-6.5 items-center gap-1 rounded-md pr-1.5 pl-2.25 @max-[288px]:not-first:hidden"
            key={tag}
          >
            {tag}
            <Cross size={10} stroke="var(--muted-foreground)" />
          </span>
        ))}
      </span>
      <span className="border-border bg-card shadow-fixture-menu flex flex-col gap-0.5 rounded-lg border p-1">
        <span className="border-border type-body flex h-9 items-center border-b px-2">touch</span>
        <span className="bg-muted type-body flex h-8.5 items-center rounded-md px-2">
          Touch friendly
        </span>
        <span className="type-body text-muted-foreground flex h-8.5 items-center px-2">
          Create “touch”
        </span>
      </span>
    </span>
  </div>
);

const FiltersPreview = () => (
  <div className="preview-stage flex flex-col justify-center gap-2.5 px-6">
    <span className="flex items-center gap-1.5">
      <span className="border-border bg-card type-row text-muted-foreground flex h-7.5 flex-1 items-center justify-between rounded-md border px-2.5">
        <span>Search…</span>
        <span className="border-border bg-muted type-label rounded border px-1">/</span>
      </span>
      <span className="border-border bg-card type-row text-muted-foreground flex h-7.5 items-center rounded-md border px-2">
        + Filter
      </span>
    </span>
    <span className="flex flex-wrap gap-1.5">
      <span className="border-border bg-card type-label inline-flex h-7 items-center overflow-hidden rounded-md border">
        <span className="text-foreground px-2">Status</span>
        <span className="border-border text-muted-foreground border-l px-2">is any of</span>
        <span className="border-border text-foreground border-l px-2">Spec ready</span>
      </span>
      <span className="border-border bg-card type-label inline-flex h-7 items-center overflow-hidden rounded-md border">
        <span className="text-foreground px-2">Price</span>
        <span className="border-border text-muted-foreground border-l px-2">is between</span>
        <span className="border-border text-foreground border-l px-2">400–2,000</span>
      </span>
    </span>
  </div>
);

const gridRow =
  "grid grid-cols-[1.5fr_1fr_0.8fr] px-2.5 py-1.5 type-label @max-[400px]:grid-cols-[1fr_52px_44px] @max-[400px]:gap-2";

const DataGridPreview = () => (
  <div className="preview-stage flex items-center justify-center p-5">
    <span className="border-border bg-card shadow-fixture-control flex w-full flex-col overflow-hidden rounded-lg border">
      <span className="border-border type-label text-muted-foreground flex h-9 items-center justify-between gap-3 border-b px-2.5">
        <span className="flex items-center gap-1.5 @max-[400px]:min-w-0 @max-[400px]:flex-1">
          <span className="border-border flex h-6 w-28 items-center rounded-md border px-2 @max-[400px]:w-auto @max-[400px]:min-w-0 @max-[400px]:flex-1">
            Search
          </span>
          <span className="border-border flex h-6 items-center rounded-md border px-2 whitespace-nowrap">
            + Filter
          </span>
        </span>
        <span className="flex items-center gap-3 @max-[300px]:hidden">
          <span>Sort</span>
          <span className="@max-[400px]:hidden">Columns</span>
        </span>
      </span>
      <span className={`${gridRow} border-border bg-muted text-muted-foreground border-b`}>
        <span>Item</span>
        <span>Status</span>
        <span className="text-right">Price</span>
      </span>
      {[
        ["Oak console", "Ready", "£1,800"],
        ["Walnut chair", "Draft", "£620"],
        ["Linen pendant", "Ready", "£410"],
        ["Travertine table", "Ordered", "£2,340"],
        ["Bouclé chair", "Ready", "£1,850"],
        ["Fluted wall lamp", "Draft", "£290"],
      ].map(([name, status, price]) => (
        <span className={`${gridRow} border-border border-b last:border-b-0`} key={name}>
          <span className="text-foreground truncate">{name}</span>
          <span className="text-muted-foreground">{status}</span>
          <span className="text-foreground text-right tabular-nums">{price}</span>
        </span>
      ))}
    </span>
  </div>
);

const DRAWINGS = {
  aperto: ApertoPreview,
  briolette: BriolettePreview,
  channel: ChannelPreview,
  datagrid: DataGridPreview,
  deck: DeckPreview,
  filters: FiltersPreview,
  halo: HaloPreview,
  imageregion: ImageRegionPreview,
  parquet: ParquetPreview,
  scrollframe: ScrollFramePreview,
  stacksheet: StacksheetPreview,
  status: StatusPreview,
  swatch: SwatchPreview,
  tags: TagsPreview,
  thumbnail: ThumbnailPreview,
  verge: VergePreview,
};

const hasDrawing = (slug: string): slug is keyof typeof DRAWINGS => Object.hasOwn(DRAWINGS, slug);

/** The catalogue tile's drawing for one component. Every slug has one. */
export const CatalogueDrawing = ({ slug }: { slug: string }) => {
  if (!hasDrawing(slug)) {
    throw new Error(`No catalogue drawing for "${slug}"`);
  }

  const Drawing = DRAWINGS[slug];

  return <Drawing />;
};
