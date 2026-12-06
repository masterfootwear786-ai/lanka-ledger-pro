import { format, isToday, isYesterday } from 'date-fns';

export type ActivityAction = 'create' | 'update' | 'delete' | 'login' | 'logout' | 'view';

export interface ActivityEntry {
  id: string;
  user_id: string;
  action_type: string;
  entity_type: string | null;
  entity_name: string | null;
  details: Record<string, any> | null;
  created_at: string;
  profile?: { full_name: string | null; email: string | null } | null;
}

/** Friendly name for the table an action touched. */
export const ACTIVITY_AREA_LABELS: Record<string, string> = {
  invoices: 'Invoice',
  sales_orders: 'Order',
  receipts: 'Receipt',
  return_notes: 'Return Note',
  credit_notes: 'Credit Note',
  debit_notes: 'Debit Note',
  bills: 'Bill',
  bill_payments: 'Bill Payment',
  contacts: 'Customer / Supplier',
  items: 'Item',
  journals: 'Journal',
  transactions: 'Transaction',
  turns: 'Turn',
  stock_movements: 'Stock Movement',
  tax_rates: 'Tax Rate',
  chart_of_accounts: 'Account',
  companies: 'Company',
  user_permissions: 'Permission',
  user_roles: 'Role',
  order_templates: 'Order Template',
  recurring_templates: 'Recurring Template',
  chat_groups: 'Chat Group',
  profiles: 'Profile',
  session: 'Sign-in',
};

export const areaLabel = (entityType?: string | null): string => {
  if (!entityType) return 'Record';
  return ACTIVITY_AREA_LABELS[entityType] ?? entityType.replace(/_/g, ' ');
};

const ACTION_LABELS: Record<string, string> = {
  create: 'Created',
  update: 'Updated',
  delete: 'Deleted',
  login: 'Signed in',
  logout: 'Signed out',
  view: 'Viewed',
};

export const actionLabel = (action: string): string => ACTION_LABELS[action] ?? action;

export const actionBadgeClass = (action: string): string => {
  switch (action) {
    case 'create':
      return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
    case 'update':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
    case 'delete':
      return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
    case 'login':
    case 'logout':
      return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
    default:
      return 'bg-muted text-muted-foreground';
  }
};

/** One readable sentence for a single activity row. */
export const describeActivity = (entry: ActivityEntry): string => {
  if (entry.action_type === 'login') return 'Signed in';
  if (entry.action_type === 'logout') return 'Signed out';

  const name = entry.entity_name?.trim();
  const area = areaLabel(entry.entity_type);
  const action = actionLabel(entry.action_type);
  return name ? `${action} ${area} · ${name}` : `${action} ${area}`;
};

/** Money attached to an activity row, when there is any. */
export const activityAmount = (entry: ActivityEntry): number | null => {
  const raw = entry.details?.grand_total ?? entry.details?.amount;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : null;
};

export const formatMoney = (value: number): string =>
  new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR',
    maximumFractionDigits: 0,
  }).format(value);

export const formatActivityTime = (iso: string): string => format(new Date(iso), 'h:mm a');

export const formatActivityDay = (iso: string): string => {
  const date = new Date(iso);
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'EEEE, MMMM d');
};

/** Newest-first rows grouped under a day key, keeping the incoming order. */
export const groupActivityByDay = <T extends { created_at: string }>(
  rows: T[],
): { day: string; entries: T[] }[] => {
  const groups: { day: string; entries: T[] }[] = [];

  rows.forEach((row) => {
    const day = formatActivityDay(row.created_at);
    const last = groups[groups.length - 1];
    if (last && last.day === day) {
      last.entries.push(row);
    } else {
      groups.push({ day, entries: [row] });
    }
  });

  return groups;
};

/** Rows newer than the given number of days, as an ISO cut-off string. */
export const daysAgoIso = (days: number): string => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
};

/** Rows from the start of today, as an ISO string in the browser's timezone. */
export const startOfTodayIso = (): string => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
};

/** Today's calendar date in the user's own timezone, as YYYY-MM-DD. */
export const localDateString = (date: Date = new Date()): string =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
