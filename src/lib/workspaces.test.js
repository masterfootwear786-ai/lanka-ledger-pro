import { describe, expect, test } from 'bun:test';
import { getWorkspaceLanding, isRouteInWorkspace } from './workspaces.ts';

const allowAll = () => true;

describe('workspace access rules', () => {
  test('admin workspace is available only to administrators and opens the dashboard', () => {
    expect(getWorkspaceLanding('admin', true, allowAll)).toBe('/dashboard');
    expect(getWorkspaceLanding('admin', false, allowAll)).toBeNull();
    expect(isRouteInWorkspace('/settings/users', 'admin')).toBe(true);
  });

  test('store contains inventory and stock management but not sales or settings', () => {
    expect(isRouteInWorkspace('/inventory/items', 'store')).toBe(true);
    expect(isRouteInWorkspace('/inventory/stock', 'store')).toBe(true);
    expect(isRouteInWorkspace('/sales/orders', 'store')).toBe(false);
    expect(isRouteInWorkspace('/settings', 'store')).toBe(false);
  });

  test('sales contains sales and customer work but not inventory or settings', () => {
    expect(isRouteInWorkspace('/sales/orders/create', 'sales')).toBe(true);
    expect(isRouteInWorkspace('/sales/stock', 'sales')).toBe(true);
    expect(isRouteInWorkspace('/sales/stock', 'store')).toBe(false);
    expect(isRouteInWorkspace('/sales/customers/customer-1', 'sales')).toBe(true);
    expect(isRouteInWorkspace('/accounting/turns', 'sales')).toBe(true);
    expect(isRouteInWorkspace('/inventory/items', 'sales')).toBe(false);
    expect(isRouteInWorkspace('/settings/users', 'sales')).toBe(false);
  });

  test('chat contains communications only', () => {
    expect(isRouteInWorkspace('/communications', 'chat')).toBe(true);
    expect(isRouteInWorkspace('/sales/orders', 'chat')).toBe(false);
    expect(isRouteInWorkspace('/inventory/stock', 'chat')).toBe(false);
  });

  test('office contains orders, customers, accounting and reports but not stock or admin settings', () => {
    expect(isRouteInWorkspace('/sales/orders/edit/order-1', 'office')).toBe(true);
    expect(isRouteInWorkspace('/sales/customers', 'office')).toBe(true);
    expect(isRouteInWorkspace('/accounting/expenses', 'office')).toBe(true);
    expect(isRouteInWorkspace('/reports/profit-loss', 'office')).toBe(true);
    expect(isRouteInWorkspace('/inventory/stock', 'office')).toBe(false);
    expect(isRouteInWorkspace('/sales/stock', 'office')).toBe(false);
    expect(isRouteInWorkspace('/settings/users', 'office')).toBe(false);
  });

  test('sales landing skips an inaccessible orders page and uses invoices', () => {
    const canAccess = (route) => route === '/sales/invoices';
    expect(getWorkspaceLanding('sales', false, canAccess)).toBe('/sales/invoices');
  });

  test('sales landing opens the sales overview page with quick actions when accessible', () => {
    expect(getWorkspaceLanding('sales', false, allowAll)).toBe('/sales');
    expect(isRouteInWorkspace('/sales', 'sales')).toBe(true);
    expect(isRouteInWorkspace('/sales', 'office')).toBe(false);
  });

  test('a workspace without any assigned feature has no landing page', () => {
    expect(getWorkspaceLanding('store', false, () => false)).toBeNull();
  });

  test('store landing opens the store overview page', () => {
    expect(getWorkspaceLanding('store', false, allowAll)).toBe('/store');
    expect(isRouteInWorkspace('/store', 'store')).toBe(true);
    expect(isRouteInWorkspace('/store', 'sales')).toBe(false);
    expect(isRouteInWorkspace('/store', 'office')).toBe(false);
  });

  test('office landing opens the office overview page', () => {
    expect(getWorkspaceLanding('office', false, allowAll)).toBe('/office');
    expect(isRouteInWorkspace('/office', 'office')).toBe(true);
    expect(isRouteInWorkspace('/office', 'sales')).toBe(false);
    expect(isRouteInWorkspace('/office', 'store')).toBe(false);
  });

  test('a person can open their own activity from every workspace', () => {
    ['sales', 'store', 'chat', 'office', 'admin'].forEach((workspace) => {
      expect(isRouteInWorkspace('/my-activity', workspace)).toBe(true);
    });
  });
});
