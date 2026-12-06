import { describe, expect, test } from 'bun:test';
import {
  actionLabel,
  activityAmount,
  areaLabel,
  describeActivity,
  groupActivityByDay,
  localDateString,
} from './activityFeed.ts';

const entry = (overrides) => ({
  id: 'row-1',
  user_id: 'user-1',
  action_type: 'create',
  entity_type: 'invoices',
  entity_name: 'INV-001',
  details: null,
  created_at: '2026-12-06T08:00:00.000Z',
  ...overrides,
});

describe('activity labels', () => {
  test('a table name becomes the area a person recognises', () => {
    expect(areaLabel('invoices')).toBe('Invoice');
    expect(areaLabel('sales_orders')).toBe('Order');
    expect(areaLabel('turns')).toBe('Turn');
    expect(areaLabel('some_new_table')).toBe('some new table');
    expect(areaLabel(null)).toBe('Record');
  });

  test('one row reads as a sentence an owner can scan', () => {
    expect(describeActivity(entry({}))).toBe('Created Invoice · INV-001');
    expect(describeActivity(entry({ entity_name: null }))).toBe('Created Invoice');
    expect(describeActivity(entry({ action_type: 'update', entity_type: 'items', entity_name: 'AJ106' }))).toBe(
      'Updated Item · AJ106',
    );
    expect(describeActivity(entry({ action_type: 'login', entity_type: 'session' }))).toBe('Signed in');
  });

  test('only a real money value is shown', () => {
    expect(activityAmount(entry({ details: { grand_total: '1500' } }))).toBe(1500);
    expect(activityAmount(entry({ details: { amount: '250' } }))).toBe(250);
    expect(activityAmount(entry({ details: {} }))).toBeNull();
    expect(activityAmount(entry({ details: null }))).toBeNull();
  });

  test('action names stay in the words people use', () => {
    expect(actionLabel('create')).toBe('Created');
    expect(actionLabel('delete')).toBe('Deleted');
    expect(actionLabel('logout')).toBe('Signed out');
  });
});

describe('activity dates', () => {
  test('a date column query uses the local calendar day', () => {
    expect(localDateString(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(localDateString(new Date(2026, 11, 6))).toBe('2026-12-06');
  });

  test('rows on the same day sit under one heading', () => {
    const groups = groupActivityByDay([
      entry({ id: 'a', created_at: '2026-12-06T09:00:00.000Z' }),
      entry({ id: 'b', created_at: '2026-12-06T08:00:00.000Z' }),
      entry({ id: 'c', created_at: '2026-12-05T18:00:00.000Z' }),
    ]);

    expect(groups.map((group) => group.entries.length)).toEqual([2, 1]);
  });
});
