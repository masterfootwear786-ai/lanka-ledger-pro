export const ASSISTANT_PAGES = [
  { path: '/sales', label: 'Sales', module: 'sales', subModule: null },
  { path: '/sales/invoices', label: 'Invoices', module: 'sales', subModule: 'invoices' },
  { path: '/sales/orders', label: 'Orders', module: 'sales', subModule: 'orders' },
  { path: '/sales/receipts', label: 'Receipts', module: 'sales', subModule: 'receipts' },
  { path: '/sales/stock', label: 'Stock availability', module: 'sales', subModule: null },
  { path: '/sales/stock/low-stock', label: 'Low stock items', module: 'sales', subModule: null },
  { path: '/sales/invoices/today', label: 'Invoices today', module: 'sales', subModule: 'invoices' },
  { path: '/sales/orders/today', label: 'Orders today', module: 'sales', subModule: 'orders' },
  { path: '/sales/receipts/today', label: 'Collections today', module: 'sales', subModule: 'receipts' },
  { path: '/sales/customers', label: 'Customers', module: 'customers', subModule: 'customers' },
  { path: '/sales/customer-outstanding', label: 'Customer outstanding', module: 'customers', subModule: 'outstanding' },
  { path: '/sales/cheques', label: 'Customer cheques', module: 'sales', subModule: 'cheques' },
  { path: '/sales/return-notes', label: 'Return notes', module: 'sales', subModule: 'return_notes' },
  { path: '/purchasing/bills', label: 'Supplier bills', module: 'purchasing', subModule: 'bills' },
  { path: '/purchasing/payments', label: 'Supplier payments', module: 'purchasing', subModule: 'payments' },
  { path: '/purchasing/cheques', label: 'Supplier cheques', module: 'purchasing', subModule: 'supplier_cheques' },
  { path: '/purchasing/suppliers', label: 'Suppliers', module: 'purchasing', subModule: 'suppliers' },
  { path: '/inventory/items', label: 'Items', module: 'inventory', subModule: 'items' },
  { path: '/inventory/main-stock', label: 'Main stock', module: 'inventory', subModule: 'main_stock' },
  { path: '/inventory/lorry-stock', label: 'Lorry stock', module: 'inventory', subModule: 'lorry_stock' },
  { path: '/inventory/warehouse', label: 'Warehouse stock', module: 'inventory', subModule: 'warehouse' },
  { path: '/accounting/expenses', label: 'Expenses', module: 'accounting', subModule: 'expenses' },
  { path: '/accounting/turns', label: 'Turns', module: 'accounting', subModule: 'turns' },
  { path: '/reports/all', label: 'Reports', module: 'reports', subModule: 'all_reports' },
  { path: '/settings/users', label: 'Users', module: 'settings', subModule: 'users' },
] as const;
export interface AssistantPermission { module: string; sub_module: string | null; can_view: boolean; can_create: boolean; }
export function assistantCan(permissions: AssistantPermission[], admin: boolean, module: string, subModule: string | null, create = false) {
  if (admin) return true;
  return permissions.some(permission => permission.module === module && (permission.sub_module === subModule || (!subModule && !create)) && (create ? permission.can_create && permission.can_view : permission.can_view));
}