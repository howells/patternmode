export interface SpecRow {
  approved: boolean;
  category: string;
  deliveryDate: string;
  id: string;
  leadWeeks: number;
  name: string;
  notes: string;
  price: number;
  status: "draft" | "ordered" | "ready";
  supplier: string;
}

export const SPEC_ROWS: readonly SpecRow[] = [
  {
    approved: true,
    category: "Joinery",
    deliveryDate: "2026-05-12",
    id: "FF-01",
    leadWeeks: 10,
    name: "Fumed oak console",
    notes: "Quarter-sawn European oak with hand-waxed satin oil finish and shadow-gap plinth.",
    price: 4280,
    status: "ready",
    supplier: "Thornwick Joinery",
  },
  {
    approved: true,
    category: "Seating",
    deliveryDate: "2026-04-28",
    id: "FF-02",
    leadWeeks: 6,
    name: "Bouclé lounge chair",
    notes: "Upholstered in undyed Belgian wool bouclé, oiled walnut frame.",
    price: 1850,
    status: "ordered",
    supplier: "Ostrand Chairs",
  },
  {
    approved: true,
    category: "Lighting",
    deliveryDate: "2026-04-18",
    id: "FF-03",
    leadWeeks: 4,
    name: "Fluted linen pendant",
    notes: "Warm 2700K dim-to-warm lamping with unlacquered brass ceiling rose.",
    price: 690,
    status: "ready",
    supplier: "Lampwright Row",
  },
  {
    approved: false,
    category: "Surfaces",
    deliveryDate: "2026-06-04",
    id: "FF-04",
    leadWeeks: 8,
    name: "Honed travertine slab",
    notes: "Unfilled Roman travertine, 20mm honed edge for kitchen island.",
    price: 6400,
    status: "draft",
    supplier: "Stonefold Yard",
  },
  {
    approved: true,
    category: "Lighting",
    deliveryDate: "2026-04-22",
    id: "FF-05",
    leadWeeks: 5,
    name: "Patina bronze wall sconce",
    notes: "Cast bronze backplate with frosted opal glass shade, IP44 rated.",
    price: 540,
    status: "ordered",
    supplier: "Bellfounder Lane",
  },
  {
    approved: true,
    category: "Textiles",
    deliveryDate: "2026-04-14",
    id: "FF-06",
    leadWeeks: 3,
    name: "Heavyweight Belgian linen drape",
    notes: "Triple pinch pleat, blackout lined, 3.2m drop across drawing room bay.",
    price: 2320,
    status: "ready",
    supplier: "Flaxmoor Weavers",
  },
  {
    approved: false,
    category: "Seating",
    deliveryDate: "2026-06-20",
    id: "FF-07",
    leadWeeks: 12,
    name: "Saddle-leather dining bench",
    notes: "Vegetable-tanned cognac hide stitched over solid ash stretchers.",
    price: 3150,
    status: "draft",
    supplier: "Saddler and Ash",
  },
  {
    approved: true,
    category: "Joinery",
    deliveryDate: "2026-05-26",
    id: "FF-08",
    leadWeeks: 9,
    name: "Limed ash bedside cabinet",
    notes: "Soft-close mitred drawer with recessed brass pull.",
    price: 1490,
    status: "ready",
    supplier: "Thornwick Joinery",
  },
];

export const STATUS: Record<
  SpecRow["status"],
  { label: string; step: "empty" | "half" | "full"; tone: "accent" | "muted" }
> = {
  draft: { label: "Draft", step: "empty", tone: "muted" },
  ordered: { label: "Ordered", step: "full", tone: "accent" },
  ready: { label: "Spec ready", step: "half", tone: "accent" },
};
