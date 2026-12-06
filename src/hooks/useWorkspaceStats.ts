import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { localDateString, type ActivityEntry } from '@/lib/activityFeed';

export interface WorkspaceStats {
  invoicesToday: { count: number; total: number };
  ordersToday: number;
  receiptsToday: { count: number; total: number };
  items: { total: number; lowStock: number };
  companyActivity: ActivityEntry[];
  myActivity: ActivityEntry[];
  lastSignIn: string | null;
  loading: boolean;
}

const EMPTY: WorkspaceStats = {
  invoicesToday: { count: 0, total: 0 },
  ordersToday: 0,
  receiptsToday: { count: 0, total: 0 },
  items: { total: 0, lowStock: 0 },
  companyActivity: [],
  myActivity: [],
  lastSignIn: null,
  loading: true,
};

/**
 * Numbers and recent history shown on the workspace landing pages:
 * today's work, stock health and the activity trail.
 */
export const useWorkspaceStats = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<WorkspaceStats>(EMPTY);

  const load = useCallback(async () => {
    if (!user) {
      setStats({ ...EMPTY, loading: false });
      return;
    }

    setStats((current) => ({ ...current, loading: true }));

    const { data: profile } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user.id)
      .single();

    const companyId = profile?.company_id;
    if (!companyId) {
      setStats({ ...EMPTY, loading: false });
      return;
    }

    const dayStart = localDateString();

    const [invoices, orders, receipts, items, companyActivity, myActivity, lastLogin] =
      await Promise.all([
        supabase
          .from('invoices')
          .select('grand_total')
          .eq('invoice_date', dayStart)
          .is('deleted_at', null)
          .eq('company_id', companyId),
        supabase
          .from('sales_orders')
          .select('id')
          .eq('order_date', dayStart)
          .is('deleted_at', null)
          .eq('company_id', companyId),
        supabase
          .from('receipts')
          .select('amount')
          .eq('receipt_date', dayStart)
          .is('deleted_at', null)
          .eq('company_id', companyId),
        supabase
          .from('items')
          .select('stock_quantity, low_stock_threshold, track_inventory')
          .eq('active', true)
          .is('deleted_at', null)
          .eq('company_id', companyId),
        supabase
          .from('activity_logs')
          .select('id, user_id, action_type, entity_type, entity_name, details, created_at')
          .eq('company_id', companyId)
          .order('created_at', { ascending: false })
          .limit(8),
        supabase
          .from('activity_logs')
          .select('id, user_id, action_type, entity_type, entity_name, details, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(6),
        supabase
          .from('login_history')
          .select('login_at')
          .eq('user_id', user.id)
          .order('login_at', { ascending: false })
          .limit(1),
      ]);

    const sum = (rows: { [k: string]: any }[] | null, key: string) =>
      (rows ?? []).reduce((total, row) => total + (Number(row[key]) || 0), 0);

    const itemList = items?.data ?? [];
    const lowStock = itemList.filter(
      (item: any) =>
        item.track_inventory &&
        Number(item.stock_quantity ?? 0) <= Number(item.low_stock_threshold ?? 0),
    ).length;

    setStats({
      invoicesToday: { count: invoices?.data?.length ?? 0, total: sum(invoices?.data, 'grand_total') },
      ordersToday: orders?.data?.length ?? 0,
      receiptsToday: { count: receipts?.data?.length ?? 0, total: sum(receipts?.data, 'amount') },
      items: { total: itemList.length, lowStock },
      companyActivity: (companyActivity?.data ?? []) as ActivityEntry[],
      myActivity: (myActivity?.data ?? []) as ActivityEntry[],
      lastSignIn: lastLogin?.data?.[0]?.login_at ?? null,
      loading: false,
    });
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...stats, refresh: load };
};
