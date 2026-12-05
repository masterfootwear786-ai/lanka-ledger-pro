import { SizeColumn, itemScale, sizeLabel } from "@/lib/sizeScale";

/** Quantity in a 39–45 stock column, with the item's real size beside it for other ranges (e.g. AJ106 → 6–10). */
export function SizeQty({ code, column, qty, scale }: { code: unknown; column: string; qty: number; scale?: unknown }) {
  const range = itemScale(code, scale);
  const label = sizeLabel(range, column as SizeColumn);
  if (label === null) return <span className="text-muted-foreground">{qty ? qty : "–"}</span>;
  if (range === "39-45") return <>{qty}</>;
  return (
    <span className="whitespace-nowrap">
      {qty}
      <span className="ml-1 text-[10px] text-muted-foreground">({label})</span>
    </span>
  );
}

/** Small "size 6" note under an editable 39–45 column for items on another range; nothing for 39–45 items. */
export function SizeHint({ code, column, scale }: { code: unknown; column: string; scale?: unknown }) {
  const range = itemScale(code, scale);
  if (range === "39-45") return null;
  const label = sizeLabel(range, column as SizeColumn);
  return <div className="text-[10px] text-muted-foreground">{label === null ? "not used" : `size ${label}`}</div>;
}
