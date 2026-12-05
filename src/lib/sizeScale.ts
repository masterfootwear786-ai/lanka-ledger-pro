/** Size ranges an item can use. Each relabels the stored size_39..size_45 columns in order. */
export type SizeScale = '39-45' | '6-10' | '36-40' | '1-5' | '35-39';
export const SIZE_COLUMNS = ['39', '40', '41', '42', '43', '44', '45'] as const;
export type SizeColumn = typeof SIZE_COLUMNS[number];

export const SIZE_SCALES: { value: SizeScale; label: string; group: string }[] = [
  { value: '39-45', label: '39 – 45', group: 'Standard' },
  { value: '6-10', label: '6 – 10', group: 'Gents' },
  { value: '36-40', label: '36 – 40', group: 'Ladies' },
  { value: '35-39', label: '35 – 39', group: 'Boys' },
  { value: '1-5', label: '1 – 5', group: 'Kids' },
];

const SCALE_LABELS: Record<SizeScale, string[]> = {
  '39-45': ['39', '40', '41', '42', '43', '44', '45'],
  '6-10': ['6', '7', '8', '9', '10'],
  '36-40': ['36', '37', '38', '39', '40'],
  '35-39': ['35', '36', '37', '38', '39'],
  '1-5': ['1', '2', '3', '4', '5'],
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

/** Order bills list size groups in: Gents first, then Ladies, Boys, Kids, Standard. */
export function scaleOrder(scale: SizeScale): number {
  return ['6-10', '36-40', '35-39', '1-5', '39-45'].indexOf(scale);
}

/** All ranges used on a document, without substituting Standard for mixed items. */
export function documentScales(scales: unknown[]): SizeScale[] {
  const unique = [...new Set(scales.map(normalizeScale))];
  return unique.length ? unique.sort((a, b) => scaleOrder(a) - scaleOrder(b)) : ['39-45'];
}

/** Art No prefixes that fix an item's size range. */
const ART_NO_SCALES: [string, SizeScale][] = [
  ['AJ106', '6-10'],
  ['AJ105', '36-40'],
  ['AJ104', '35-39'],
  ['AJ103', '1-5'],
];

export function scaleFromArtNo(artNo: unknown): SizeScale | null {
  const code = String(artNo ?? '').replace(/[\s-]/g, '').toUpperCase();
  return ART_NO_SCALES.find(([p]) => code.startsWith(p))?.[1] ?? null;
}

/** Range used for an item: its Art No prefix wins, otherwise the range saved on the item. */
export function itemScale(artNo: unknown, stored: unknown): SizeScale {
  return scaleFromArtNo(artNo) ?? normalizeScale(stored);
}

/** Art No part of a line description such as "AJ105 - Black". */
export function artNoOf(description: unknown): string {
  return String(description ?? '').split(' - ')[0].trim();
}

/**
 * Text for one stored size column in a list or print: "-" when empty or unused by the item's range,
 * the plain quantity for 39–45 items, and "qty (size)" for other ranges so the real size stays visible.
 */
export function sizeText(artNo: unknown, column: SizeColumn | number, qty: unknown, stored?: unknown): string {
  const scale = itemScale(artNo, stored);
  const label = sizeLabel(scale, String(column) as SizeColumn);
  const n = Number(qty) || 0;
  if (label === null || n === 0) return '-';
  return scale === '39-45' ? String(n) : `${n} (${label})`;
}

/** Spreadsheet value for a size column: numbers for 39–45 items, "qty (size)" for other ranges. */
export function sizeExport(artNo: unknown, column: SizeColumn | number, qty: unknown, stored?: unknown): number | string {
  const scale = itemScale(artNo, stored);
  const n = Number(qty) || 0;
  if (scale === '39-45') return n;
  const text = sizeText(artNo, column, qty, stored);
  return text === '-' ? 0 : text;
}

/** Stock list text: keeps zero and negative counts, adds the real size for non 39–45 ranges. */
export function stockSizeText(code: unknown, column: SizeColumn | number, qty: unknown, stored?: unknown): string {
  const scale = itemScale(code, stored);
  const n = Number(qty) || 0;
  const label = sizeLabel(scale, String(column) as SizeColumn);
  if (scale === '39-45') return String(n);
  if (label === null) return n ? String(n) : '–';
  return `${n} (${label})`;
}
