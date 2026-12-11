import { describe, test, expect } from 'bun:test';
import { assistantDraftSchema, assistantInvoiceLines } from './voiceAssistant.ts';
const customerId = '11111111-1111-4111-8111-111111111111';
const itemId = '22222222-2222-4222-8222-222222222222';
const draft = { customerId, documentType: 'invoice', date: '2026-12-12', paymentMethod: 'credit', notes: '', lines: [{itemId, sizes:[{size:'6',quantity:2},{size:'10',quantity:3}]}] };
describe('voice invoice draft', () => {
  test('spoken Gents sizes map to existing stored columns and saved prices', () => {
    const [line] = assistantInvoiceLines(draft, [{id:itemId,code:'AJ10601',name:'Shoe',color:'BLK',size_scale:'39-45',sale_price:1000}]);
    expect(line.size_39).toBe(2); expect(line.size_43).toBe(3); expect(line.size_45).toBe(0);
    expect(line.total_pairs).toBe(5); expect(line.line_total).toBe(5000);
  });
  test('invalid shoe sizes cannot silently become another size', () => {
    expect(() => assistantInvoiceLines({...draft,lines:[{itemId,sizes:[{size:'39',quantity:2}]}]}, [{id:itemId,code:'AJ10601',name:'Shoe',color:'BLK',size_scale:null,sale_price:1000}])).toThrow('Size 39');
  });
  test('missing saved items are rejected', () => { expect(() => assistantInvoiceLines(draft, [])).toThrow('no longer available'); });
  test('zero and negative quantities are rejected', () => {
    for (const quantity of [0,-1]) expect(assistantDraftSchema.safeParse({...draft,lines:[{itemId,sizes:[{size:'6',quantity}]}]}).success).toBe(false);
  });
});