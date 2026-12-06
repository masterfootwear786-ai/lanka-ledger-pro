# Architecture

- Workspace selection is a session-scoped presentation layer over the existing permission system; workspace filtering must never replace the route permission guards or server-side access rules.
- Shoe size ranges: items.size_scale (values in SIZE_SCALES, src/lib/sizeScale.ts) relabels the existing size_39..size_45 columns in order; why: keeps stock and invoice storage unchanged. An Art No prefix (scaleFromArtNo) overrides the stored scale. Bills group lines by scale with a size heading row per group. Orders, return notes, send-documents and stock lists keep 39–45 columns and show non-standard ranges as "qty (size)" via sizeText/stockSizeText/SizeQty; why: mixed-range lists stay readable without changing table layouts.
- Invoice create, edit and preview headings use documentScales and SizeRangeHeading to stack distinct item ranges; why: mixed invoices must not fall back to misleading Standard labels.
- Return Note entry labels each quantity with the item's actual size; returnNoteQuantities clears unused columns, calculates totals, and resets quantities on range changes so returned pairs are not reassigned to different shoe sizes.

- Authentication emails use the managed auth-email-hook SDK and React Email templates; deploy the handler after template changes so hosted emails match previews.
- Cheques are stored as a JSON array in the `reference` column of `receipts` (customer) and `bill_payments` (supplier); postponing one moves its `cheque_date` and appends a record to that cheque's `postponements` array through src/lib/chequePostponements.ts, and date reminders read the same array; why: date changes keep a full history without new tables or columns.
- Supplier payment lists, exports and previews parse cheque references with paymentReference helpers; why: stored cheque JSON must render as readable payment details without changing storage.
