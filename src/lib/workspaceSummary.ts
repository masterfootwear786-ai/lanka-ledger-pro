export type SummaryKind = 'invoices' | 'orders' | 'collections' | 'low-stock' | 'active-items';

export const SUMMARY_PATHS: Record<SummaryKind, string> = {
  invoices: '/sales/invoices/today',
  orders: '/sales/orders/today',
  collections: '/sales/receipts/today',
  'low-stock': '/sales/stock/low-stock',
  'active-items': '/inventory/items/active',
};

export interface StockThresholdItem {
  track_inventory: boolean | null;
  stock_quantity: number | null;
  low_stock_threshold: number | null;
}

/** Matches the existing workspace stock metric, including zero/negative holdings. */
export const isLowStockItem = (item: StockThresholdItem) => Boolean(item.track_inventory) &&
  Number(item.stock_quantity ?? 0) <= Number(item.low_stock_threshold ?? 0);
