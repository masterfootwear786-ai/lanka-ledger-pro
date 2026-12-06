import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { paymentCheques } from '@/lib/paymentReference';

interface PaymentPreviewProps {
  payment: any;
  onClose: () => void;
  onPrint: (payment: any) => void;
}

const money = (amount: number) => `Rs. ${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const date = (value?: string) => value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString() : '—';

export function PaymentPreviewDialog({ payment, onClose, onPrint }: PaymentPreviewProps) {
  const [allocations, setAllocations] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setAllocations([]);
    setError('');
    if (!payment) return;
    setLoading(true);
    supabase.from('payment_allocations').select('amount, bills(bill_no, bill_date)').eq('payment_id', payment.id)
      .then(({ data, error }) => {
        if (!active) return;
        setAllocations(data || []);
        setError(error ? 'Unable to load bill allocations.' : '');
        setLoading(false);
      });
    return () => { active = false; };
  }, [payment]);

  if (!payment) return null;
  const cheques = paymentCheques(payment.reference);
  return (
    <Dialog open={!!payment} onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Payment Preview — {payment.payment_no}</DialogTitle></DialogHeader>
        <div className="flex justify-end"><Button variant="outline" size="sm" onClick={() => onPrint(payment)}><Printer className="h-4 w-4 mr-2" />Print</Button></div>
        <dl className="grid grid-cols-2 gap-4 border-b pb-4 text-sm">
          {[
            ['Payment No', payment.payment_no], ['Payment Date', date(payment.payment_date)],
            ['Supplier', payment.contacts?.name || '—'], ['Payment Method', cheques.length ? 'Cheque' : payment.reference === 'Bank Transfer' ? 'Bank Transfer' : 'Cash'],
          ].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-muted-foreground">{label}</dt><dd className="font-semibold break-words mt-1">{value}</dd></div>)}
        </dl>
        <div className="bg-muted rounded-md p-4"><p className="text-sm text-muted-foreground">Amount Paid</p><p className="text-2xl font-bold mt-1">{money(payment.amount)}</p></div>
        {cheques.length > 0 && <section className="space-y-3"><h3 className="font-semibold">Cheque Details</h3>{cheques.map((cheque, index) => <dl key={index} className="grid grid-cols-2 sm:grid-cols-3 gap-3 border rounded-md p-4 text-sm">
          {[
            ['Cheque No', cheque.cheque_no], ['Cheque Date', date(cheque.cheque_date)], ['Amount', money(Number(cheque.amount))],
            ['Bank', cheque.cheque_bank || '—'], ['Branch', cheque.cheque_branch || '—'], ['Holder', cheque.cheque_holder || '—'], ['Status', cheque.status || 'pending'],
          ].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="font-medium break-words mt-1">{value}</dd></div>)}
        </dl>)}</section>}
        {!cheques.length && payment.reference && <div><p className="text-sm text-muted-foreground">Reference</p><p className="break-words">{payment.reference}</p></div>}
        {loading && <p className="text-sm text-muted-foreground">Loading bill allocations…</p>}
        {error && <p className="text-sm text-destructive">{error}</p>}
        {allocations.length > 0 && <section><h3 className="font-semibold mb-2">Bill Allocations</h3>{allocations.map((allocation, index) => <div key={index} className="flex flex-wrap justify-between gap-2 border-b py-2 text-sm"><span>{allocation.bills?.bill_no} <span className="text-muted-foreground">{date(allocation.bills?.bill_date)}</span></span><span className="font-medium">{money(allocation.amount)}</span></div>)}</section>}
        {payment.notes && <section><h3 className="font-semibold mb-1">Notes</h3><p className="text-sm whitespace-pre-wrap break-words">{payment.notes}</p></section>}
      </DialogContent>
    </Dialog>
  );
}