import { SIZE_COLUMNS, SizeScale, activeColumns } from './sizeScale';

export type ReturnSizeField = `size_${typeof SIZE_COLUMNS[number]}`;
export type ReturnQuantities = Record<ReturnSizeField, number>;

/** Only sizes in the item's range contribute to returned pairs and value. */
export function returnNoteQuantities(
  values: Partial<ReturnQuantities>,
  scale: SizeScale,
  unitPrice: number,
  reset = false,
) {
  const active = activeColumns(scale);
  const sizes = Object.fromEntries(SIZE_COLUMNS.map((column) => {
    const value = Number(values[`size_${column}`]);
    return [`size_${column}`, !reset && active.includes(column) && Number.isFinite(value)
      ? Math.max(0, Math.floor(value)) : 0];
  })) as ReturnQuantities;
  const quantity = Object.values(sizes).reduce((sum, count) => sum + count, 0);
  return { ...sizes, quantity, line_total: quantity * unitPrice };
}