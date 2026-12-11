import { z } from 'zod';
import { itemScale, SIZE_COLUMNS, sizeLabel } from './sizeScale';

export const assistantDraftSchema = z.object({
  customerId: z.string().uuid(),
  documentType: z.enum(['invoice', 'order']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  paymentMethod: z.enum(['cash', 'credit']),
  notes: z.string().max(1000),
  lines: z.array(z.object({ itemId: z.string().uuid(), sizes: z.array(z.object({ size: z.string().max(3), quantity: z.number().int().positive().max(10000) })).min(1).max(7) })).min(1).max(50),
});
export type AssistantDraft = z.infer<typeof assistantDraftSchema>;
export interface AssistantItem { id: string; code: string; name: string; color: string | null; size_scale: string | null; sale_price: number | null; }

export function assistantInvoiceLines(draft: AssistantDraft, items: AssistantItem[]) {
  return draft.lines.map(line => {
    const item = items.find(item => item.id === line.itemId);
    if (!item) throw new Error('An item is no longer available.');
    const quantities = { size_39: 0, size_40: 0, size_41: 0, size_42: 0, size_43: 0, size_44: 0, size_45: 0 };
    for (const entry of line.sizes) {
      const column = SIZE_COLUMNS.find(column => sizeLabel(itemScale(item.code, item.size_scale), column) === entry.size);
      if (!column) throw new Error(`Size ${entry.size} is not available for ${item.code}.`);
      quantities[`size_${column}`] += entry.quantity;
    }
    const pairs = Object.values(quantities).reduce((a, b) => a + b, 0);
    const price = Number(item.sale_price ?? 0);
    return { id: crypto.randomUUID(), art_no: item.code, description: item.name, color: item.color ?? '', ...quantities, total_pairs: pairs, unit_price: price, tax_rate: 0, tax_amount: 0, line_total: pairs * price, discount_selected: false };
  });
}