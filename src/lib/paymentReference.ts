export interface PaymentCheque {
  cheque_no: string;
  cheque_date?: string;
  cheque_bank?: string;
  cheque_branch?: string;
  cheque_holder?: string;
  amount?: number;
  status?: string;
}

export function paymentCheques(reference: string | null | undefined): PaymentCheque[] {
  if (!reference) return [];
  try {
    const parsed: unknown = JSON.parse(reference);
    return Array.isArray(parsed)
      ? parsed.filter((value): value is PaymentCheque =>
          typeof value === 'object' && value !== null && typeof value.cheque_no === 'string')
      : [];
  } catch {
    return [];
  }
}

export function paymentReferenceText(reference: string | null | undefined): string {
  const cheques = paymentCheques(reference);
  if (!cheques.length) return reference || 'Cash';
  return cheques.map(cheque => [
    `Cheque ${cheque.cheque_no}`,
    cheque.cheque_date,
    cheque.cheque_bank,
    `Rs. ${Number(cheque.amount || 0).toLocaleString('en-US')}`,
  ].filter(Boolean).join(' · ')).join('\n');
}