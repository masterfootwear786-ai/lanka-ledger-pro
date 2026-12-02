import { describe, expect, test } from 'bun:test';
import { buildSalesStockRows } from './salesStock.ts';

const items = [
  { id: 'item-1', code: 'ART-100', name: 'Design One', color: 'Black' },
  { id: 'item-2', code: 'ART-200', name: 'Design Two', color: 'Brown' },
];

const stock = [
  { item_id: 'item-1', size: '39', quantity: 2, stock_type: 'lorry' },
  { item_id: 'item-1', size: '39', quantity: 3, stock_type: 'store' },
  { item_id: 'item-1', size: '40', quantity: 4, stock_type: 'store' },
  { item_id: 'item-1', size: '39', quantity: 5, stock_type: 'main' },
];

describe('sales stock availability', () => {
  test('all stock adds lorry and warehouse by size without double-counting main stock', () => {
    const [row] = buildSalesStockRows(items, stock, 'all');
    expect(row.quantities['39']).toBe(5);
    expect(row.quantities['40']).toBe(4);
    expect(row.total).toBe(9);
  });

  test('lorry view shows only lorry quantities', () => {
    const [row] = buildSalesStockRows(items, stock, 'lorry');
    expect(row.quantities['39']).toBe(2);
    expect(row.quantities['40']).toBe(0);
    expect(row.total).toBe(2);
  });

  test('an art number without stock shows zero for every size', () => {
    const rows = buildSalesStockRows(items, stock, 'store');
    expect(rows[1].artNo).toBe('ART-200');
    expect(rows[1].total).toBe(0);
    expect(Object.values(rows[1].quantities)).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });
});
