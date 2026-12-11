import * as React from 'npm:react@18.3.1'
import { Body, Container, Head, Heading, Html, Preview, Section, Text, Hr, Row, Column } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props {
  contactName?: string; customerCode?: string; invoiceNo?: string; date?: string; dueDate?: string;
  currency?: string; amount?: number; subtotal?: number; discount?: number; tax?: number;
  message?: string; subject?: string; terms?: string; pdfAttached?: boolean;
  lines?: { description: string; quantity: number; unit_price: number; line_total: number }[];
}
// Email-safe counterparts of the application's primary, foreground, muted and border tokens.
const colors = { primary: '#6366f1', foreground: '#0f172a', muted: '#64748b', border: '#e2e8f0', surface: '#f8fafc', white: '#ffffff' }
const main = { backgroundColor: colors.white, fontFamily: 'Arial, sans-serif', color: colors.foreground }
const container = { maxWidth: '640px', margin: '0 auto', padding: '24px 20px' }
const header = { borderBottom: `4px solid ${colors.primary}`, paddingBottom: '20px' }
const label = { color: colors.muted, fontSize: '12px', margin: '0 0 6px' }
const text = { fontSize: '14px', lineHeight: '22px', margin: '8px 0' }
const cell = { padding: '10px 6px', borderBottom: `1px solid ${colors.border}`, fontSize: '13px', verticalAlign: 'top' as const, overflowWrap: 'anywhere' as const }
const dateText = (date?: string) => date && !Number.isNaN(Date.parse(date)) ? new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—'
export const InvoiceEmail = ({ contactName = 'Customer', customerCode, invoiceNo = '—', date, dueDate, currency = 'LKR', amount = 0, subtotal, discount, tax, message, terms, pdfAttached, lines = [] }: Props) => {
  const money = (value: number) => `${currency} ${Number(value).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  return <Html lang="en"><Head /><Preview>Invoice {invoiceNo} · {money(amount)} · VORTEX FOOTWEAR</Preview><Body style={main}><Container style={container}>
    <Section style={header}><Heading style={{ fontSize: '24px', margin: '0 0 8px' }}>VORTEX FOOTWEAR</Heading><Text style={label}>Accounts Team</Text></Section>
    <Heading style={{ fontSize: '22px', margin: '24px 0 16px' }}>Invoice {invoiceNo}</Heading>
    <Section style={{ backgroundColor: colors.surface, padding: '16px' }}><Row><Column><Text style={label}>BILL TO</Text><Text style={text}>{customerCode ? `${customerCode} — ` : ''}{contactName}</Text></Column></Row><Row><Column><Text style={label}>INVOICE DATE</Text><Text style={text}>{dateText(date)}</Text></Column><Column><Text style={label}>DUE DATE</Text><Text style={text}>{dateText(dueDate)}</Text></Column></Row></Section>
    <Text style={{ ...text, whiteSpace: 'pre-wrap' }}>{message?.trim() || `Dear ${contactName},\n\nPlease find your invoice details below. If you have any questions about this invoice, please contact our Accounts Team.`}</Text>
    {lines.length > 0 && <Section style={{ margin: '20px 0', overflowWrap: 'anywhere' }}><table width="100%" cellPadding="0" cellSpacing="0" style={{ borderCollapse: 'collapse', tableLayout: 'fixed' }}><thead><tr><th style={{ ...cell, textAlign: 'left', width: '40%' }}>Description</th><th style={{ ...cell, textAlign: 'right', width: '12%' }}>Qty</th><th style={{ ...cell, textAlign: 'right', width: '24%' }}>Rate</th><th style={{ ...cell, textAlign: 'right', width: '24%' }}>Total</th></tr></thead><tbody>{lines.map((line, index) => <tr key={index}><td style={cell}>{line.description}</td><td style={{ ...cell, textAlign: 'right' }}>{line.quantity}</td><td style={{ ...cell, textAlign: 'right' }}>{money(line.unit_price)}</td><td style={{ ...cell, textAlign: 'right' }}>{money(line.line_total)}</td></tr>)}</tbody></table></Section>}
    <Section style={{ padding: '16px', backgroundColor: colors.surface }}>{subtotal !== undefined && <Text style={text}>Subtotal: {money(subtotal)}</Text>}{Boolean(discount) && <Text style={text}>Discount: {money(discount ?? 0)}</Text>}{Boolean(tax) && <Text style={text}>Tax: {money(tax ?? 0)}</Text>}<Text style={{ ...text, fontSize: '18px', fontWeight: 'bold' }}>Invoice Total: {money(amount)}</Text></Section>
    {terms && <Section><Text style={label}>PAYMENT TERMS</Text><Text style={{ ...text, whiteSpace: 'pre-wrap' }}>{terms}</Text></Section>}
    {pdfAttached && <Text style={text}>Your invoice PDF is attached to this email.</Text>}
    <Hr style={{ borderColor: colors.border, margin: '24px 0' }} /><Text style={{ ...text, color: colors.muted }}>VORTEX FOOTWEAR · Accounts Team</Text>
  </Container></Body></Html>
}
export const template = {
  component: InvoiceEmail,
  subject: (data: Record<string, unknown>) => typeof data.subject === 'string' && data.subject.trim() ? data.subject.replace(/[\r\n]+/g, ' ').slice(0, 150) : `Invoice ${data.invoiceNo || '—'} — VORTEX FOOTWEAR`,
  displayName: 'Invoice',
  previewData: { contactName: 'Sample Customer', customerCode: 'CUS-001', invoiceNo: 'INV-001', date: '2026-12-11', dueDate: '2026-12-25', amount: 15000, subtotal: 15000, pdfAttached: true, lines: [{ description: 'Footwear · AJ106 · Black', quantity: 10, unit_price: 1500, line_total: 15000 }] },
} satisfies TemplateEntry
