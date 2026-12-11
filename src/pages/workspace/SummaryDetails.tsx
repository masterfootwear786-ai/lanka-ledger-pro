import { useEffect, useState } from 'react';
import { ArrowLeft, Download, Printer, RefreshCw, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { localDateString } from '@/lib/activityFeed';
import { isLowStockItem, type SummaryKind } from '@/lib/workspaceSummary';
import { useCompanyBrand } from '@/hooks/useCompanyBrand';
import { downloadSummaryPdf, printSummaryReport, type SummaryReport } from '@/lib/summaryReport';
import { toast } from 'sonner';

interface SummaryRow { id: string; number: string; name: string; date: string; status: string; amount: number; threshold?: number; color?: string; }
const LABELS: Record<SummaryKind, string> = { invoices: 'Invoices today', orders: 'Orders today', collections: 'Collections today', 'low-stock': 'Low stock items', 'active-items': 'Active items' };

export default function SummaryDetails({ kind }: { kind: SummaryKind }) {
  const { user } = useAuth();
  const { company } = useCompanyBrand();
  const navigate = useNavigate();
  const [rows, setRows] = useState<SummaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [refresh, setRefresh] = useState(0);
  const today = localDateString();
  const stock = kind === 'low-stock' || kind === 'active-items';

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true); setError(''); setRows([]);
      try {
        if (!user) throw new Error('Please sign in again.');
        const { data: profile, error: profileError } = await supabase.from('profiles').select('company_id').eq('id', user.id).single();
        if (profileError || !profile?.company_id) throw new Error('Unable to find your company.');
        const companyId = profile.company_id;
        let result: SummaryRow[] = [];
        if (kind === 'low-stock' || kind === 'active-items') {
          const { data, error } = await supabase.from('items').select('id,code,name,color,stock_quantity,low_stock_threshold,track_inventory').eq('company_id', companyId).eq('active', true).is('deleted_at', null).order('code');
          if (error) throw error;
          result = (data ?? []).filter(item => kind === 'active-items' || isLowStockItem(item)).map(item => ({ id: item.id, number: item.code, name: item.name, color: item.color ?? '—', date: '', status: '', amount: Number(item.stock_quantity ?? 0), threshold: Number(item.low_stock_threshold ?? 0) }));
        } else if (kind === 'invoices') {
          const { data, error } = await supabase.from('invoices').select('id,invoice_no,invoice_date,status,grand_total,customer:contacts(code,name)').eq('company_id', companyId).eq('invoice_date', today).is('deleted_at', null).order('created_at', { ascending: false });
          if (error) throw error;
          result = (data ?? []).map(row => ({ id: row.id, number: row.invoice_no, date: row.invoice_date, status: row.status ?? '—', amount: Number(row.grand_total ?? 0), name: row.customer ? `${row.customer.code} — ${row.customer.name}` : '—' }));
        } else if (kind === 'orders') {
          const { data, error } = await supabase.from('sales_orders').select('id,order_no,order_date,status,grand_total,customer:contacts(code,name)').eq('company_id', companyId).eq('order_date', today).is('deleted_at', null).order('created_at', { ascending: false });
          if (error) throw error;
          result = (data ?? []).map(row => ({ id: row.id, number: row.order_no, date: row.order_date, status: row.status ?? '—', amount: Number(row.grand_total ?? 0), name: row.customer ? `${row.customer.code} — ${row.customer.name}` : '—' }));
        } else {
          const { data, error } = await supabase.from('receipts').select('id,receipt_no,receipt_date,amount,posted,customer:contacts(code,name)').eq('company_id', companyId).eq('receipt_date', today).is('deleted_at', null).order('created_at', { ascending: false });
          if (error) throw error;
          result = (data ?? []).map(row => ({ id: row.id, number: row.receipt_no, date: row.receipt_date, status: row.posted ? 'Posted' : 'Draft', amount: Number(row.amount ?? 0), name: row.customer ? `${row.customer.code} — ${row.customer.name}` : '—' }));
        }
        if (!cancelled) setRows(result);
      } catch (error) {
        if (!cancelled) setError(error instanceof Error ? error.message : 'Unable to load details.');
      } finally { if (!cancelled) setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, [user, kind, today, refresh]);

  const filtered = rows.filter(row => `${row.number} ${row.name} ${row.color ?? ''} ${row.status}`.toLowerCase().includes(search.toLowerCase()));
  const total = filtered.reduce((sum, row) => sum + row.amount, 0);
  const format = (amount: number) => amount.toLocaleString('en-LK', { maximumFractionDigits: 2 });
  const report: SummaryReport = {
    company: company?.name ?? 'VORTEX FOOTWEAR', title: LABELS[kind], date: today, search,
    summary: `${filtered.length} ${stock ? 'items' : 'records'}${stock ? '' : ` | ${kind === 'collections' ? 'Received' : 'Total'}: Rs. ${format(total)}`}`,
    columns: stock ? ['Art No', 'Item', 'Colour', 'Threshold', 'Stock (pairs)'] : ['Document #', 'Customer', 'Date', 'Status', 'Amount (Rs.)'],
    rows: filtered.map(row => [row.number, row.name, stock ? row.color ?? '—' : row.date, stock ? format(row.threshold ?? 0) : row.status.replace(/_/g, ' '), format(row.amount)]),
  };
  const exportReport = (print: boolean) => {
    try {
      if (print) { if (!printSummaryReport(report)) toast.error('Allow pop-ups to print this report.'); }
      else downloadSummaryPdf(report, `${kind}-${today}.pdf`);
    } catch { toast.error('Unable to prepare the report. Please try again.'); }
  };
  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-start gap-3"><Button variant="outline" size="icon" aria-label="Back" title="Back" onClick={() => navigate(-1)}><ArrowLeft className="h-4 w-4" /></Button><div><h1 className="text-2xl font-semibold">{LABELS[kind]}</h1><p className="mt-1 text-sm text-muted-foreground">{stock ? (kind === 'active-items' ? 'Active items' : 'Active, inventory-tracked items at or below their stock threshold') : new Date(`${today}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p></div></div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="icon" title="Print" aria-label="Print" disabled={loading || Boolean(error)} onClick={() => exportReport(true)}><Printer className="h-4 w-4" /></Button>
        <Button variant="outline" size="icon" title="Download PDF" aria-label="Download PDF" disabled={loading || Boolean(error)} onClick={() => exportReport(false)}><Download className="h-4 w-4" /></Button>
        <Button variant="outline" size="icon" title="Refresh" aria-label="Refresh" disabled={loading} onClick={() => setRefresh(value => value + 1)}><RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} /></Button>
      </div>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-4 border-y py-4"><p className="text-sm"><strong className="text-lg tabular-nums">{loading ? '—' : filtered.length}</strong> {stock ? 'items' : 'records'}</p>{!stock && <p className="text-sm">{kind === 'collections' ? 'Received' : 'Total'} <strong className="text-lg tabular-nums">Rs. {loading ? '—' : format(total)}</strong></p>}<div className="relative w-full sm:w-72"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="pl-9" value={search} onChange={event => setSearch(event.target.value)} aria-label="Search details" placeholder={stock ? 'Art No, name or colour' : 'Document number or customer'} /></div></div>
    {error ? <div role="alert" className="text-destructive">{error}</div> : <div className="overflow-x-auto rounded-lg border"><Table><TableHeader><TableRow><TableHead>{stock ? 'Art No' : 'Document #'}</TableHead><TableHead>{stock ? 'Item' : 'Customer'}</TableHead><TableHead>{stock ? 'Colour' : 'Date'}</TableHead><TableHead>{stock ? 'Threshold' : 'Status'}</TableHead><TableHead className="text-right">{stock ? 'Stock (pairs)' : 'Amount (Rs.)'}</TableHead></TableRow></TableHeader><TableBody>{loading ? <TableRow><TableCell colSpan={5} className="h-24 text-center text-muted-foreground">Loading…</TableCell></TableRow> : filtered.length === 0 ? <TableRow><TableCell colSpan={5} className="h-24 text-center text-muted-foreground">{search ? 'No matching records.' : stock ? (kind === 'active-items' ? 'No active items.' : 'No items are at or below their stock threshold.') : 'No records for today.'}</TableCell></TableRow> : filtered.map(row => <TableRow key={row.id}><TableCell className="font-medium">{row.number}</TableCell><TableCell className="min-w-40">{row.name}</TableCell><TableCell>{stock ? row.color : row.date}</TableCell><TableCell className="capitalize">{stock ? format(row.threshold ?? 0) : row.status.replace(/_/g, ' ')}</TableCell><TableCell className="text-right font-medium tabular-nums">{format(row.amount)}</TableCell></TableRow>)}</TableBody></Table></div>}
  </div>;
}
