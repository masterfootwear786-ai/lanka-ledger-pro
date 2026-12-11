import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { itemScale, SIZE_COLUMNS, sizeLabel } from './size-scale.ts';

export type LookupKind = 'outstanding' | 'cheque' | 'item';
export interface LookupRecord { title: string; fields: { label: string; value: string }[]; }
export interface LookupResult { reply: string; records: LookupRecord[]; source: string; checkedAt: string; }
export const normalizeIdentifier = (value: string) => value.replace(/[\s-]/g, '').toUpperCase();

export function matchCustomers<T extends { code: string; name: string }>(contacts: T[], message: string): T[] {
  const codes = (message.match(/[A-Za-z]+[ -]*\d+/g) ?? []).map(normalizeIdentifier);
  const exact = contacts.filter(contact => codes.includes(normalizeIdentifier(contact.code)) || normalizeIdentifier(message) === normalizeIdentifier(contact.code));
  return exact.length ? exact : contacts.filter(contact => message.toLowerCase().includes(contact.name.toLowerCase()));
}

export function lookupIntent(message: string): LookupKind | null {
  if (/\b(create|prepare|draft|invoice|order)\b|හදන්න|සාදන්න/i.test(message)) return null;
  if (/out?standing|oustanding|balance|හිඟ|ශේෂ/i.test(message)) return 'outstanding';
  if (/cheque|check number|chq|චෙක්|චෙක/i.test(message) || /^\s*\d{3,}\s*$/.test(message)) return 'cheque';
  if (/stock|art\s*(?:no|number)|arat|AJ\s*-?\s*\d+|තොග/i.test(message)) return 'item';
  return null;
}

export function chequeEntries(reference: string | null): Record<string, unknown>[] {
  try {
    const parsed: unknown = JSON.parse(reference ?? 'null');
    return Array.isArray(parsed) ? parsed.filter((entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null && !Array.isArray(entry)) : [];
  } catch { return []; }
}

interface Receipt { customer_id: string; amount: number; reference: string | null; }
interface Invoice { customer_id: string; grand_total: number; }
export function customerBalance(id: string, invoices: Invoice[], receipts: Receipt[], returns: Invoice[]) {
  const invoiced = invoices.filter(row => row.customer_id === id).reduce((s, r) => s + Number(r.grand_total ?? 0), 0);
  const returnCredit = returns.filter(row => row.customer_id === id).reduce((s, r) => s + Number(r.grand_total ?? 0), 0);
  let paid = 0, pending = 0, returned = 0;
  for (const receipt of receipts.filter(row => row.customer_id === id)) {
    const cheques = chequeEntries(receipt.reference);
    if (!cheques.length) paid += Number(receipt.amount ?? 0);
    for (const cheque of cheques) {
      const amount = Number(cheque.amount ?? 0);
      if (cheque.status === 'passed') paid += amount;
      else if (cheque.status === 'returned') returned += amount;
      else pending += amount;
    }
  }
  const net = invoiced - paid - returnCredit;
  return { invoiced, paid, returnCredit, pending, returned, outstanding: Math.max(0, net), credit: Math.max(0, -net), toCollect: Math.max(0, net - pending) };
}

interface StockRow { item_id: string; size: string; quantity: number; stock_type: string; }
export function itemStock(item: { id: string; code: string; size_scale: string | null }, stock: StockRow[]) {
  const scale = itemScale(item.code, item.size_scale);
  return SIZE_COLUMNS.map(column => ({ size: sizeLabel(scale, column), lorry: stock.filter(row => row.item_id === item.id && row.size === column && row.stock_type === 'lorry').reduce((s, r) => s + Number(r.quantity ?? 0), 0), warehouse: stock.filter(row => row.item_id === item.id && row.size === column && row.stock_type === 'store').reduce((s, r) => s + Number(r.quantity ?? 0), 0) })).filter(row => row.size !== null);
}

export async function allRows<T>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; from < 20000; from += 500) {
    const result = await query(from, from + 499);
    if (result.error) throw new Error('Saved details could not be loaded. Please try again.');
    rows.push(...(result.data ?? []));
    if ((result.data?.length ?? 0) < 500) return rows;
  }
  throw new Error('Too many records to check completely. Please use the detailed report instead.');
}

const money = (n: number) => `Rs. ${n.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const field = (label: string, value: unknown) => ({ label, value: String(value ?? '—') });
export async function runLookup(client: SupabaseClient, companyId: string, kind: LookupKind, message: string, language: string, can: (module: string, sub: string | null) => boolean): Promise<LookupResult> {
  const si = language === 'si', ta = language === 'ta';
  const result = (records: LookupRecord[], source: string, summary: string): LookupResult => ({ records: records.slice(0, 30), source, checkedAt: new Date().toISOString(), reply: `${summary}${records.length > 30 ? (si ? `\nමුළු වාර්තා ${records.length}; පළමු 30 පෙන්වයි.` : ta ? `\nமொத்தம் ${records.length}; முதல் 30 காட்டப்பட்டுள்ளன.` : `\n${records.length} matches; showing the first 30.`) : ''}` });
  if (kind === 'cheque') {
    const customerAccess = can('sales', 'cheques'), supplierAccess = can('purchasing', 'supplier_cheques');
    if (!customerAccess && !supplierAccess) throw new Error('You do not have access to cheque details.');
    const number = message.match(/\b\d{3,}\b/)?.[0];
    if (!number) return result([], 'Cheques', si ? 'චෙක් අංකය සඳහන් කරන්න.' : ta ? 'காசோலை எண்ணை வழங்கவும்.' : 'Please provide the cheque number.');
    const [receipts, payments] = await Promise.all([
      customerAccess ? allRows((a,b) => client.from('receipts').select('receipt_no,receipt_date,reference,contacts(name,code)').eq('company_id',companyId).is('deleted_at',null).order('id').range(a,b)) : [],
      supplierAccess ? allRows((a,b) => client.from('bill_payments').select('payment_no,payment_date,reference,contacts(name,code)').eq('company_id',companyId).is('deleted_at',null).order('id').range(a,b)) : [],
    ]);
    const records: LookupRecord[] = [];
    for (const [type, rows] of [['Customer', receipts], ['Supplier', payments]] as const) for (const row of rows) {
      for (const cheque of chequeEntries(row.reference)) {
        if (String(cheque.cheque_no ?? cheque.chequeNo ?? '').trim() !== number) continue;
        const contact = Array.isArray(row.contacts) ? row.contacts[0] : row.contacts;
        const history = Array.isArray(cheque.postponements) ? cheque.postponements : [];
        records.push({ title: `${type} cheque ${number}`, fields: [field('Contact', `${contact?.code ?? ''} — ${contact?.name ?? '—'}`), field('Document', 'receipt_no' in row ? row.receipt_no : row.payment_no), field('Recorded date', 'receipt_date' in row ? row.receipt_date : row.payment_date), field('Amount', money(Number(cheque.amount ?? 0))), field('Cheque date', cheque.cheque_date ?? cheque.date), field('Bank', cheque.cheque_bank ?? cheque.bank), field('Branch', cheque.cheque_branch ?? cheque.branch), field('Holder', cheque.cheque_holder ?? cheque.holder), field('Status', cheque.status ?? 'pending'), ...history.filter((h): h is Record<string, unknown> => typeof h === 'object' && h !== null).map(h => field('Postponement', `${h.previous_date} → ${h.new_date} · ${h.reason ?? ''} · ${h.requested_by ?? ''} · ${h.note ?? ''}`))] });
      }
    }
    return result(records, 'Customer / Supplier cheques', records.length ? (si ? `චෙක් අංක ${number}: වාර්තා ${records.length} හමු විය.` : ta ? `காசோலை ${number}: ${records.length} பதிவுகள்.` : `Cheque ${number}: ${records.length} matching record(s).`) : (si ? `චෙක් අංක ${number} සඳහා ඔබට බැලිය හැකි වාර්තා නැත.` : ta ? `${number} எண்ணுக்கு அணுகக்கூடிய பதிவுகள் இல்லை.` : `No accessible cheque matches ${number}.`));
  }
  if (kind === 'outstanding') {
    if (!can('customers','outstanding')) throw new Error('You do not have access to customer outstanding balances.');
    const [contacts, invoices, receipts, returns] = await Promise.all([
      allRows<{id:string;code:string;name:string}>((a,b) => client.from('contacts').select('id,code,name').eq('company_id',companyId).eq('contact_type','customer').is('deleted_at',null).order('id').range(a,b)),
      allRows<Invoice>((a,b) => client.from('invoices').select('customer_id,grand_total').eq('company_id',companyId).is('deleted_at',null).order('id').range(a,b)),
      allRows<Receipt>((a,b) => client.from('receipts').select('customer_id,amount,reference').eq('company_id',companyId).is('deleted_at',null).order('id').range(a,b)),
      allRows<Invoice>((a,b) => client.from('return_notes').select('customer_id,grand_total').eq('company_id',companyId).is('deleted_at',null).order('id').range(a,b)),
    ]);
    const matches = matchCustomers(contacts,message);
    const targeted = matches.length > 0;
    // An explicit customer identifier must never fall back to everyone's balance.
    const remaining = message.replace(/\b(show|all|my|our|us|customer|customers|out?standing|oustanding|balance|balances|total|details|detils|balanna|balnna|penwanna|keeyada|keeyak|thiyenawada|please|the|me|mata|eka|for|of)\b|හිඟ|ශේෂ|පෙන්වන්න|මුදල|බලන්න|සියලුම/gi,'').replace(/[\s?.!,]/g,'');
    if (!targeted && remaining) return result([], 'Customer statement balances', si ? 'එම පාරිභෝගිකයා හමු නොවීය. නිවැරදි customer code හෝ සම්පූර්ණ නම දෙන්න.' : ta ? 'வாடிக்கையாளர் கிடைக்கவில்லை. சரியான குறியீடு அல்லது முழுப் பெயரை வழங்கவும்.' : 'Customer not found. Please provide the exact customer code or full name.');
    const balances = (targeted ? matches : contacts).map(c => ({ ...c, ...customerBalance(c.id,invoices,receipts,returns) })).filter(c => targeted || c.outstanding > 0).sort((a,b) => b.outstanding-a.outstanding);
    const total = balances.reduce((s,c) => s+c.outstanding,0);
    return result(balances.map(c => ({ title: `${c.code} — ${c.name}`, fields: [field('Outstanding',money(c.outstanding)),field('To collect',money(c.toCollect)),field('Pending cheques',money(c.pending)),field('Credit balance',money(c.credit)),field('Invoiced',money(c.invoiced)),field('Cash / passed cheques',money(c.paid)),field('Return credits',money(c.returnCredit)),field('Returned cheques',money(c.returned))] })), 'Customer statement balances', si ? `හිඟ මුදල ${money(total)} · පාරිභෝගිකයන් ${balances.length}.` : ta ? `நிலுவை ${money(total)} · ${balances.length} வாடிக்கையாளர்கள்.` : `Outstanding ${money(total)} · ${balances.length} customer(s).`);
  }
  if (!can('sales',null) && !can('inventory','items')) throw new Error('You do not have access to stock details.');
  const items = await allRows<{id:string;code:string;name:string;color:string|null;size_scale:string|null;sale_price:number;low_stock_threshold:number;stock_quantity:number}>((a,b) => client.from('items').select('id,code,name,color,size_scale,sale_price,low_stock_threshold,stock_quantity').eq('company_id',companyId).eq('active',true).is('deleted_at',null).order('id').range(a,b));
  const identifier = message.match(/AJ[\s-]*\d+/i)?.[0] ?? message.match(/(?:art\s*(?:no|number)|arat)\s*[:#]?\s*([\w-]+)/i)?.[1];
  const query = normalizeIdentifier(identifier ?? message);
  const exact = items.filter(item => normalizeIdentifier(item.code) === query);
  let selected = exact.length ? exact : identifier ? items.filter(item => normalizeIdentifier(item.code).startsWith(query)) : items.filter(item => query.includes(normalizeIdentifier(item.code)) || message.toLowerCase().includes(item.name.toLowerCase()));
  if (!selected.length && !identifier && /stock|තොග/i.test(message)) selected = items;
  if (!selected.length) return result([], 'Stock by size', si ? 'එම Art No හමු නොවීය. නිවැරදි Art No දෙන්න.' : ta ? 'அந்த Art No கிடைக்கவில்லை.' : 'No matching Art No found. Please provide the exact Art No.');
  const stock = await allRows<StockRow>((a,b) => client.from('stock_by_size').select('item_id,size,quantity,stock_type').eq('company_id',companyId).in('stock_type',['lorry','store']).order('id').range(a,b));
  const location = /warehouse|ගබඩා/i.test(message) ? 'warehouse' : /lorry|ලොරි/i.test(message) ? 'lorry' : 'all';
  const records = selected.map(item => {
    const sizes = itemStock(item,stock);
    const quantities = sizes.map(s => ({...s,total:location === 'warehouse' ? s.warehouse : location === 'lorry' ? s.lorry : s.lorry+s.warehouse}));
    return { title: `${item.code} · ${item.color ?? '—'}`, fields: [field('Item',item.name),field('Sale price',money(Number(item.sale_price))),field('Location',location === 'all' ? 'Lorry + Warehouse' : location),field('Total pairs',quantities.reduce((s,r)=>s+r.total,0)),...quantities.map(s => field(`Size ${s.size}`,`${s.total} pairs${location === 'all' ? ` · Lorry ${s.lorry} / Warehouse ${s.warehouse}` : ''}`))] };
  });
  return result(records,'Stock by size — Lorry / Warehouse', si ? `Art No විස්තර ${records.length} හමු විය. ප්‍රමාණ සහ තොග ස්ථාන පහත දැක්වේ.` : ta ? `${records.length} பொருள் பதிவுகள்; அளவுகள் மற்றும் இருப்பிடங்கள் கீழே.` : `${records.length} item record(s), with actual shoe sizes and stock locations below.`);
}