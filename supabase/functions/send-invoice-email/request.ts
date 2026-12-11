import { z } from 'npm:zod@3.25.76'

// Only saved invoice identity and reviewed wording may be supplied by the browser.
export const InvoiceEmailRequest = z.object({
  invoiceId: z.string().uuid(), sendId: z.string().uuid(),
  subject: z.string().max(150).optional(), body: z.string().max(5000).optional(),
  pdfBase64: z.string().max(10000000).regex(/^[A-Za-z0-9+/]*={0,2}$/).optional(),
})