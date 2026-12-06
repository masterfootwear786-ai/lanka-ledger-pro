export type WorkspaceId = 'sales' | 'store' | 'chat' | 'office' | 'admin';

export const WORKSPACE_IDS: WorkspaceId[] = ['sales', 'store', 'chat', 'office', 'admin'];

export const WORKSPACE_LABELS: Record<WorkspaceId, string> = {
  sales: 'Sales',
  store: 'Store',
  chat: 'Chat',
  office: 'Office',
  admin: 'Admin',
};

const WORKSPACE_ROUTES: Record<WorkspaceId, string[]> = {
  sales: ['/sales', '/accounting/turns', '/purchasing/hot-selling', '/send-documents'],
  store: ['/inventory', '/store'],
  chat: ['/communications'],
  office: [
    '/office',
    '/sales/orders',
    '/sales/invoices',
    '/sales/receipts',
    '/sales/customers',
    '/sales/customer-profiles',
    '/sales/customer-outstanding',
    '/accounting',
    '/reports',
    '/send-documents',
  ],
  admin: [],
};

export const isWorkspaceId = (value: string | null): value is WorkspaceId =>
  value !== null && WORKSPACE_IDS.includes(value as WorkspaceId);

export const isRouteInWorkspace = (pathname: string, workspace: WorkspaceId): boolean => {
  // Workspaces, the workspace landing pages and a person's own history are
  // reachable from every workspace.
  if (
    workspace === 'admin' ||
    pathname === '/' ||
    pathname === '/profile' ||
    pathname === '/my-activity'
  ) {
    return true;
  }

  return WORKSPACE_ROUTES[workspace].some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
};

export const getWorkspaceLanding = (
  workspace: WorkspaceId,
  isAdmin: boolean,
  canAccessRoute: (route: string) => boolean,
): string | null => {
  if (workspace === 'admin') return isAdmin ? '/dashboard' : null;
  if (workspace === 'chat') return '/communications';

  const candidates: Record<Exclude<WorkspaceId, 'admin' | 'chat'>, string[]> = {
    sales: [
      '/sales',
      '/sales/orders',
      '/sales/invoices',
      '/sales/receipts',
      '/sales/customers',
      '/accounting/turns',
      '/send-documents',
    ],
    store: [
      '/store',
      '/inventory/items',
      '/inventory/stock',
      '/inventory/main-stock',
      '/inventory/lorry-stock',
      '/inventory/warehouse',
    ],
    office: [
      '/office',
      '/accounting/expenses',
      '/sales/orders',
      '/sales/invoices',
      '/sales/receipts',
      '/sales/customers',
      '/reports/all',
    ],
  };

  return candidates[workspace].find(canAccessRoute) ?? null;
};
