import { describe, test, expect } from 'bun:test';
import { lookupIntent, customerBalance, itemStock, chequeEntries, allRows, runLookup, matchCustomers } from '../../supabase/functions/_shared/assistant-lookups.ts';

describe('assistant saved-record searches', () => {
  test('an exact customer code never selects another customer with a shorter code', () => {
    const contacts=[{code:'MST 01',name:'Short code'},{code:'MST 016',name:'Exact code'}];
    expect(matchCustomers(contacts,'Show outstanding for MST 016')).toEqual([contacts[1]]);
    expect(matchCustomers(contacts,'Show outstanding for MST 999')).toEqual([]);
  });
  test('outstanding and Romanized Sinhala cheque and Art No requests use fast lookups', () => {
    expect(lookupIntent('oustanding balnna')).toBe('outstanding');
    expect(lookupIntent('chq 495218 detils')).toBe('cheque');
    expect(lookupIntent('AJ10501')).toBe('item');
    expect(lookupIntent('stock balanna')).toBe('item');
    expect(lookupIntent('495218')).toBe('cheque');
    expect(lookupIntent('Prepare invoice for AJ10501')).toBe(null);
  });
  test('statement balance subtracts return credits and only passed cheques', () => {
    const balance = customerBalance('c', [{customer_id:'c',grand_total:10000}], [
      {customer_id:'c',amount:1000,reference:null},
      {customer_id:'c',amount:9000,reference:JSON.stringify([{amount:2000,status:'passed'},{amount:3000,status:'pending'},{amount:4000,status:'returned'}])},
    ], [{customer_id:'c',grand_total:1500}]);
    expect(balance).toEqual({invoiced:10000,paid:3000,returnCredit:1500,pending:3000,returned:4000,outstanding:5500,credit:0,toCollect:2500});
  });
  test('overpayments produce credit instead of negative outstanding', () => {
    expect(customerBalance('c',[{customer_id:'c',grand_total:1000}],[{customer_id:'c',amount:1500,reference:null}],[])).toMatchObject({outstanding:0,credit:500,toCollect:0});
  });
  test('AJ105 actual sizes sum only lorry and warehouse, retaining negative counts', () => {
    const rows=itemStock({id:'i',code:'AJ10501',size_scale:'39-45'},[
      {item_id:'i',size:'39',quantity:5,stock_type:'lorry'},
      {item_id:'i',size:'39',quantity:7,stock_type:'store'},
      {item_id:'i',size:'39',quantity:100,stock_type:'main'},
      {item_id:'i',size:'40',quantity:-2,stock_type:'lorry'},
    ]);
    expect(rows.map(r=>r.size)).toEqual(['36','37','38','39','40']);
    expect(rows[0]).toEqual({size:'36',lorry:5,warehouse:7});
    expect(rows[1].lorry).toBe(-2);
  });
  test('manually chosen size ranges use the saved range', () => {
    expect(itemStock({id:'i',code:'CUSTOM',size_scale:'1-5'},[]).map(r=>r.size)).toEqual(['1','2','3','4','5']);
  });
  test('cheque parsing preserves postponements and safely ignores ordinary references', () => {
    const cheque={cheque_no:'495218',postponements:[{previous_date:'2026-12-12',new_date:'2026-12-15'}]};
    expect(chequeEntries(JSON.stringify([cheque]))[0]).toEqual(cheque);
    expect(chequeEntries('Bank transfer')).toEqual([]);
  });
  test('record paging includes matches beyond the first 500 rows', async () => {
    const rows=Array.from({length:501},(_,id)=>({id}));
    const result=await allRows((from,to)=>Promise.resolve({data:rows.slice(from,to+1),error:null}));
    expect(result.length).toBe(501); expect(result[500].id).toBe(500);
  });
  test('a failed data page never returns a false partial balance', async () => {
    await expect(allRows(()=>Promise.resolve({data:null,error:{message:'failed'}}))).rejects.toThrow('could not be loaded');
  });
  test('lookups reject denied access before reading records', async () => {
    for (const kind of ['cheque','outstanding','item']) await expect(runLookup({},'company',kind,'495218','en',()=>false)).rejects.toThrow('access');
  });
});