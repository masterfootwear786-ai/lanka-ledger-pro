export const SALES_STOCK_SIZES = ['39', '40', '41', '42', '43', '44', '45'] as const;

export type SalesStockSize = (typeof SALES_STOCK_SIZES)[number];
export type SalesStockType = 'all' | 'lorry' | 'store';

export interface SalesStockItem {
  id: string;
  code: string;
  name: string;
  color: string | null;
}

export interface SalesStockQuantity {
  item_id: string;
  size: string;
  quantity: number | null;
  stock_type: string;
}

export interface SalesStockRow {
  itemId: string;
  artNo: string;
  name: string;
  color: string;
  quantities: Record<SalesStockSize, number>;
  total: number;
}

const emptyQuantities = (): Record<SalesStockSize, number> => ({
  '39': 0,
  '40': 0,
  '41': 0,
  '42': 0,
  '43': 0,
  '44': 0,
  '45': 0,
});

export function buildSalesStockRows(
  items: SalesStockItem[],
  stock: SalesStockQuantity[],
  stockType: SalesStockType,
): SalesStockRow[] {
  const quantitiesByItem = new Map<string, Record<SalesStockSize, number>>();

  stock.forEach((entry) => {
    // Main stock is the combined Lorry + Warehouse view, not a third quantity to add.
    if (stockType === 'all' && entry.stock_type !== 'lorry' && entry.stock_type !== 'store') return;
    if (stockType !== 'all' && entry.stock_type !== stockType) return;
    if (!SALES_STOCK_SIZES.includes(entry.size as SalesStockSize)) return;

    const quantities = quantitiesByItem.get(entry.item_id) ?? emptyQuantities();
    const size = entry.size as SalesStockSize;
    quantities[size] += Number(entry.quantity ?? 0);
    quantitiesByItem.set(entry.item_id, quantities);
  });

  return items
    .map((item) => {
      const quantities = quantitiesByItem.get(item.id) ?? emptyQuantities();
      const total = SALES_STOCK_SIZES.reduce((sum, size) => sum + quantities[size], 0);

      return {
        itemId: item.id,
        artNo: item.code,
        name: item.name,
        color: item.color || '—',
        quantities,
        total,
      };
    })
    .sort((a, b) =>
      a.artNo.localeCompare(b.artNo, undefined, { numeric: true }) ||
      a.color.localeCompare(b.color),
    );
}
