import { InvoiceEmailRequest } from './request.ts'

const request = { invoiceId: '11111111-1111-4111-8111-111111111111', sendId: '22222222-2222-4222-8222-222222222222' }
Deno.test('invoice emails require a saved invoice identity', () => {
  if (InvoiceEmailRequest.safeParse({ ...request, invoiceId: '' }).success) throw new Error('Empty invoice identity accepted')
})
Deno.test('invoice emails ignore browser recipients and totals', () => {
  const parsed = InvoiceEmailRequest.parse({ ...request, to: 'other@example.com', amount: 1 })
  if ('to' in parsed || 'amount' in parsed) throw new Error('Browser may override saved invoice data')
})
Deno.test('invoice emails retain reviewed Sinhala wording', () => {
  const body = 'ඔබගේ ඉන්වොයිසිය අමුණා ඇත.'
  if (InvoiceEmailRequest.parse({ ...request, body }).body !== body) throw new Error('Reviewed message changed')
})