# Architecture

- Keep the pure shoe-size mapping in the functions shared directory and re-export it to the frontend; deployment bundles exclude frontend source, so one shared mapping must be reachable by both environments.

- Assistant financial and stock lookups read paginated caller-session records and return server-calculated fields, not model-calculated figures; statement-style balances include return credits and separate pending cheques, and operational stock sums only Lorry/Warehouse with actual size labels.

- Voice assistant commands use a shared page allowlist and caller-session data plus stored roles/permissions; invoice/order commands only prepare size-aware drafts for the existing form, never save, send, delete or bypass workspace guards.

- Summary detail printing and PDF downloads use the same filtered rows and totals from the page; why: exports match the records the user is viewing without another data query.

- Workspace summary detail routes keep the parent module's permission guard and workspace path; daily lists use localDateString and low-stock lists share isLowStockItem with the counters so drill-down records match their tiles.
- Recent-activity summary details preserve the overview's newest-eight company rows or item rows within the newest-six personal actions; why: opening a tile must show the records counted without expanding access.

- Invoice emails use the registered React Email invoice template and dedicated send-invoice-email function; load invoice and recipient through the caller's session so standard and AI-written messages share one layout without trusting browser totals or recipients.

- Turn fuel fill-ups use separate turn_daily_expenses rows on the same date, each with its own amount and odometer; preserve row order with created_at so reopening keeps fuel-trip calculations consistent.

- Workspace selection is a session-scoped presentation layer over the existing permission system; workspace filtering must never replace the route permission guards or server-side access rules.
- Shoe size ranges: items.size_scale (values in SIZE_SCALES, src/lib/sizeScale.ts) relabels the existing size_39..size_45 columns in order; why: keeps stock and invoice storage unchanged. An Art No prefix (scaleFromArtNo) overrides the stored scale. Bills group lines by scale with a size heading row per group. Orders, return notes, send-documents and stock lists keep 39–45 columns and show non-standard ranges as "qty (size)" via sizeText/stockSizeText/SizeQty; why: mixed-range lists stay readable without changing table layouts.
- Invoice create, edit and preview headings use documentScales and SizeRangeHeading to stack distinct item ranges; why: mixed invoices must not fall back to misleading Standard labels.
- Return Note entry labels each quantity with the item's actual size; returnNoteQuantities clears unused columns, calculates totals, and resets quantities on range changes so returned pairs are not reassigned to different shoe sizes.

- Authentication emails use the managed auth-email-hook SDK and React Email templates; deploy the handler after template changes so hosted emails match previews.
- Cheques are stored as a JSON array in the `reference` column of `receipts` (customer) and `bill_payments` (supplier); postponing one moves its `cheque_date` and appends a record to that cheque's `postponements` array through src/lib/chequePostponements.ts, and date reminders read the same array; why: date changes keep a full history without new tables or columns.
- Supplier payment lists, exports and previews parse cheque references with paymentReference helpers; why: stored cheque JSON must render as readable payment details without changing storage.
- AI calls live only in edge functions through `npm:@lovable.dev/ai-gateway` with generated types in supabase/functions/_shared/ai-gateway; draft-document-message writes the message and SendDocumentDropdown sends it through the existing email/WhatsApp paths; why: one send path per channel, and drafts are always reviewed before sending.
- Edge functions that act for a signed-in user call requireUser from supabase/functions/_shared/require-user.ts; why: verify_jwt is off, so each function must reject anonymous callers itself.
