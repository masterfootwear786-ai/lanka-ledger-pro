import { test, expect } from 'bun:test';
import { assistantCan, ASSISTANT_PAGES } from '../../supabase/functions/_shared/assistant-actions.ts';
test('voice invoice preparation requires invoice view and create permission', () => {
  const permissions=[{module:'sales',sub_module:'invoices',can_view:true,can_create:false}];
  expect(assistantCan(permissions,false,'sales','invoices',true)).toBe(false);
  expect(assistantCan([{...permissions[0],can_create:true}],false,'sales','invoices',true)).toBe(true);
  expect(assistantCan([{...permissions[0],can_view:false,can_create:true}],false,'sales','invoices',true)).toBe(false);
});
test('voice navigation never gives invoice users access to admin or supplier pages', () => {
  const permissions=[{module:'sales',sub_module:'invoices',can_view:true,can_create:true}];
  expect(assistantCan(permissions,false,'settings','users')).toBe(false);
  expect(assistantCan(permissions,false,'purchasing','bills')).toBe(false);
  expect(ASSISTANT_PAGES.some(page=>page.path==='https://example.com')).toBe(false);
});