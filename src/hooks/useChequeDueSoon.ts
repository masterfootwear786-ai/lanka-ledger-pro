import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { ChequePostponement } from "@/lib/chequePostponements";

interface ChequeRow {
  cheque_no: string;
  amount: number;
  cheque_date: string;
  cheque_bank?: string;
  cheque_branch?: string;
  cheque_holder?: string;
  status?: string;
  postponements?: ChequePostponement[];
}

export interface CustomerChequeDueItem extends ChequeRow {
  party_name: string;
  doc_no: string;
}

export interface SupplierChequeDueItem extends ChequeRow {
  party_name: string;
  doc_no: string;
}

/** Parse the JSON cheque array stored in a document's `reference` column. */
function parseCheques(reference?: string | null): ChequeRow[] {
  if (!reference) return [];
  try {
    const parsed = JSON.parse(reference);
    return Array.isArray(parsed) ? (parsed as ChequeRow[]) : [];
  } catch {
    return [];
  }
}

/**
 * Customer cheques still waiting to be cleared, flattened for the
 * cheque date reminder card.
 */
export function useCustomerChequeDueSoon() {
  const [items, setItems] = useState<CustomerChequeDueItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('receipts')
        .select('id, receipt_no, reference, customer:contacts(name)')
        .is('deleted_at', null)
        .order('receipt_date', { ascending: false });

      if (!active) return;

      if (error) {
        setItems([]);
      } else {
        setItems(
          (data || []).flatMap((receipt: any) =>
            parseCheques(receipt.reference)
              .filter((cheque) => !cheque.status || cheque.status === 'pending')
              .map((cheque) => ({
                ...cheque,
                party_name: receipt.customer?.name || '',
                doc_no: receipt.receipt_no || '',
              })),
          ),
        );
      }
      setLoading(false);
    };

    load();
    return () => {
      active = false;
    };
  }, []);

  return { items, loading };
}

/**
 * Supplier cheques still waiting to be cleared, flattened for the
 * cheque date reminder card.
 */
export function useSupplierChequeDueSoon() {
  const [items, setItems] = useState<SupplierChequeDueItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('bill_payments')
        .select('id, payment_no, reference, supplier:contacts(name)')
        .is('deleted_at', null)
        .order('payment_date', { ascending: false });

      if (!active) return;

      if (error) {
        setItems([]);
      } else {
        setItems(
          (data || []).flatMap((payment: any) =>
            parseCheques(payment.reference)
              .filter((cheque) => !cheque.status || cheque.status === 'pending')
              .map((cheque) => ({
                ...cheque,
                party_name: payment.supplier?.name || '',
                doc_no: payment.payment_no || '',
              })),
          ),
        );
      }
      setLoading(false);
    };

    load();
    return () => {
      active = false;
    };
  }, []);

  return { items, loading };
}

/** Both sides at once, for a combined reminder card. */
export function useAllChequesDueSoon() {
  const customer = useCustomerChequeDueSoon();
  const supplier = useSupplierChequeDueSoon();

  const items = useMemo(
    () => [...customer.items, ...supplier.items],
    [customer.items, supplier.items],
  );

  return { items, loading: customer.loading || supplier.loading };
}
