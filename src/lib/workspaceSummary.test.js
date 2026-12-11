import { describe, expect, test } from 'bun:test';
import { isLowStockItem, SUMMARY_PATHS } from './workspaceSummary.ts';
import { isRouteInWorkspace } from './workspaces.ts';
describe('workspace summary details', () => {
  test('stock at its threshold and negative stock remain in the low-stock count', () => {
    expect(isLowStockItem({track_inventory:true, stock_quantity:10, low_stock_threshold:10})).toBe(true);
    expect(isLowStockItem({track_inventory:true, stock_quantity:-1, low_stock_threshold:0})).toBe(true);
    expect(isLowStockItem({track_inventory:true, stock_quantity:11, low_stock_threshold:10})).toBe(false);
  });
  test('untracked items never count as low stock', () => {
    expect(isLowStockItem({track_inventory:false, stock_quantity:0, low_stock_threshold:10})).toBe(false);
  });
  test('each sales summary remains within the Sales workspace', () => {
    for (const kind of ['invoices', 'orders', 'collections', 'low-stock']) expect(isRouteInWorkspace(SUMMARY_PATHS[kind], 'sales')).toBe(true);
    expect(new Set(Object.values(SUMMARY_PATHS)).size).toBe(5);
  });
  test('Office supports document details and Store supports its own stock detail route', () => {
    for (const kind of ['invoices','orders','collections']) expect(isRouteInWorkspace(SUMMARY_PATHS[kind], 'office')).toBe(true);
    expect(isRouteInWorkspace('/inventory/items/low-stock', 'store')).toBe(true);
    expect(isRouteInWorkspace(SUMMARY_PATHS['low-stock'], 'store')).toBe(false);
  });
  test('remaining summary routes stay inside their own workspace', () => {
    expect(isRouteInWorkspace(SUMMARY_PATHS['active-items'], 'store')).toBe(true);
    expect(isRouteInWorkspace('/store/item-changes', 'store')).toBe(true);
    expect(isRouteInWorkspace('/store/recent-activity', 'store')).toBe(true);
    expect(isRouteInWorkspace('/office/recent-activity', 'office')).toBe(true);
    expect(isRouteInWorkspace('/office/recent-activity', 'store')).toBe(false);
    expect(isRouteInWorkspace('/store/item-changes', 'office')).toBe(false);
  });
});
