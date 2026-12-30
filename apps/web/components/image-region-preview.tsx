import Image from "next/image";

export const ImageRegionPreview = () => (
  <div className="preview-stage flex flex-col items-center justify-center gap-3 @max-[264px]:gap-2 @max-[264px]:px-3">
    <span className="shadow-fixture-photo relative aspect-79/53 w-58 shrink-0 overflow-hidden rounded-lg @max-[264px]:w-[min(100%,calc((100cqh-56px)*1.49))]">
      <Image
        alt=""
        className="size-full object-cover"
        height={848}
        sizes="232px"
        src="/media/concrete-room.jpg"
        width={1264}
      />
      <span className="shadow-fixture-edge absolute inset-0 rounded-lg" />
      <span
        className="absolute top-[19.34%] left-[31.33%] h-[33.96%] w-[55.38%] outline-white"
        style={{
          boxShadow: "0 0 0 2.5px rgb(29 29 27 / 55%), 0 0 0 400px rgb(29 29 27 / 38%)",
          outlineStyle: "solid",
          outlineWidth: "1.5px",
        }}
      >
        {["top-0 left-0", "top-0 left-full", "top-full left-0", "top-full left-full"].map(
          (corner) => (
            <span
              className={`absolute size-2 -translate-1/2 rounded-full bg-white shadow-sm ring-1 ring-black/45 @max-[264px]:size-1.5 ${corner}`}
              key={corner}
            />
          ),
        )}
      </span>
    </span>
    <span className="text-muted-foreground @max-[264px]:type-label font-mono text-xs">
      700 × 288
    </span>
  </div>
);
