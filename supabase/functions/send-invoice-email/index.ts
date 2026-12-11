import { serve } from 'https://deno.land/std@0.190.0/http/server.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3.25.76'
import { EmailAPIError } from 'npm:@lovable.dev/email-js@0.17.0'
import { requireUser } from '../_shared/require-user.ts'
import { sendTemplateEmail } from '../_shared/transactional-email-templates/send-email.ts'
import { InvoiceEmailRequest } from './request.ts'

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: { message: 'Method not allowed' } }, 405)
  try {
    if (!await requireUser(req)) return json({ error: { message: 'Please sign in again.' } }, 401)
    const parsed = InvoiceEmailRequest.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return json({ error: { message: 'Invalid invoice email details.', details: parsed.error.flatten().fieldErrors } }, 400)
    const { invoiceId, sendId, subject, body, pdfBase64 } = parsed.data
    const url = Deno.env.get('SUPABASE_URL'); const key = Deno.env.get('SUPABASE_ANON_KEY')
    if (!url || !key) return json({ error: { message: 'Email service is not configured.' } }, 500)
    // Use the caller's session: existing invoice/contact access rules remain authoritative.
    const db = createClient(url, key, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
    const { data: invoice, error } = await db.from('invoices').select('*').eq('id', invoiceId).is('deleted_at', null).single()
    if (error || !invoice) return json({ error: { message: 'Invoice not found or access denied.' } }, 404)
    const [{ data: customer, error: customerError }, { data: lines, error: linesError }] = await Promise.all([
      db.from('contacts').select('name,code,email').eq('id', invoice.customer_id).eq('company_id', invoice.company_id).is('deleted_at', null).single(),
      db.from('invoice_lines').select('description,quantity,unit_price,line_total').eq('invoice_id', invoiceId).is('deleted_at', null).order('line_no'),
    ])
    if (customerError || linesError) return json({ error: { message: 'Unable to read the invoice details.' } }, 403)
    if (!customer?.email || !z.string().email().safeParse(customer.email).success) return json({ error: { message: 'Add a valid email address to this customer first.' } }, 400)
    const pdf = pdfBase64 ? Uint8Array.from(atob(pdfBase64), char => char.charCodeAt(0)) : undefined
    const result = await sendTemplateEmail('invoice', customer.email, {
      templateData: { contactName: customer.name, customerCode: customer.code, invoiceNo: invoice.invoice_no, date: invoice.invoice_date, dueDate: invoice.due_date, currency: invoice.currency_code || 'LKR', amount: invoice.grand_total ?? 0, subtotal: invoice.subtotal ?? 0, discount: invoice.discount, tax: invoice.tax_total, terms: invoice.terms, lines: lines ?? [], subject, message: body, pdfAttached: Boolean(pdf?.length) },
      idempotencyKey: `invoice-${invoiceId}-${sendId}`,
      attachments: pdf?.length ? [{ filename: 'invoice.pdf', content: pdf, content_type: 'application/pdf' }] : undefined,
    })
    if (!result.sent) return json({ success: false, error: { message: 'This customer has opted out or cannot receive emails from this sender.' } }, 409)
    return json({ success: true })
  } catch (error) {
    console.error('Invoice email failed:', error)
    if (error instanceof EmailAPIError) return json({ success: false, error: { message: error.code === 'domain_not_verified' ? 'Email sending is waiting for sender-domain verification.' : error.message, code: error.code } }, error.status || 500)
    return json({ success: false, error: { message: 'Unable to send the invoice email. Please try again.' } }, 500)
  }
})
