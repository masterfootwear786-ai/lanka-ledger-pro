/** Size ranges an item can use. Each relabels the stored size_39..size_45 columns in order. */
export type SizeScale = '39-45' | '6-10' | '36-41' | '1-6' | '6-12';
export const SIZE_COLUMNS = ['39', '40', '41', '42', '43', '44', '45'] as const;
export type SizeColumn = typeof SIZE_COLUMNS[number];

export const SIZE_SCALES: { value: SizeScale; label: string; group: string }[] = [
  { value: '39-45', label: '39 – 45', group: 'Standard' },
  { value: '6-10', label: '6 – 10', group: 'Gents' },
  { value: '36-41', label: '36 – 41', group: 'Ladies' },
  { value: '1-6', label: '1 – 6', group: 'Kids' },
  { value: '6-12', label: '6 – 12', group: 'Boys' },
];

const SCALE_LABELS: Record<SizeScale, string[]> = {
  '39-45': ['39', '40', '41', '42', '43', '44', '45'],
  '6-10': ['6', '7', '8', '9', '10'],
  '36-41': ['36', '37', '38', '39', '40', '41'],
  '1-6': ['1', '2', '3', '4', '5', '6'],
  '6-12': ['6', '7', '8', '9', '10', '11', '12'],
};

export function normalizeScale(value: unknown): SizeScale {
  return SIZE_SCALES.some((s) => s.value === value) ? (value as SizeScale) : '39-45';
}

export function scaleGroupName(scale: SizeScale): string {
  return SIZE_SCALES.find((s) => s.value === scale)?.group ?? 'Standard';
}

/** Label shown for a stored size column; null when that column is not used by the scale. */
export function sizeLabel(scale: SizeScale, column: SizeColumn): string | null {
  return SCALE_LABELS[scale][SIZE_COLUMNS.indexOf(column)] ?? null;
}

export function activeColumns(scale: SizeScale): SizeColumn[] {
  return SIZE_COLUMNS.filter((c) => sizeLabel(scale, c) !== null);
}

/** The scale shared by every given item, or 39-45 when mixed or empty. */
export function commonScale(scales: unknown[]): SizeScale {
  const list = scales.map(normalizeScale);
  return list.length > 0 && list.every((s) => s === list[0]) ? list[0] : '39-45';
}

/** Order bills list size groups in: Gents first, then Ladies, Kids, Boys, Standard. */
export function scaleOrder(scale: SizeScale): number {
  return ['6-10', '36-41', '1-6', '6-12', '39-45'].indexOf(scale);
}
