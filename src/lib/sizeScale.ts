export type SizeScale = '39-45' | '6-10';
export const SIZE_COLUMNS = ['39', '40', '41', '42', '43', '44', '45'] as const;
export type SizeColumn = typeof SIZE_COLUMNS[number];

const SMALL_LABELS: Record<SizeColumn, string | null> = {
  '39': '6', '40': '7', '41': '8', '42': '9', '43': '10', '44': null, '45': null,
};

export function normalizeScale(value: unknown): SizeScale {
  return value === '6-10' ? '6-10' : '39-45';
}

/** Label shown for a stored size column; null when that column is not used by the scale. */
export function sizeLabel(scale: SizeScale, column: SizeColumn): string | null {
  return scale === '6-10' ? SMALL_LABELS[column] : column;
}

export function activeColumns(scale: SizeScale): SizeColumn[] {
  return SIZE_COLUMNS.filter((c) => sizeLabel(scale, c) !== null);
}

/** The scale shared by every given item, or 39-45 when mixed or empty. */
export function commonScale(scales: unknown[]): SizeScale {
  const list = scales.map(normalizeScale);
  return list.length > 0 && list.every((s) => s === '6-10') ? '6-10' : '39-45';
}
