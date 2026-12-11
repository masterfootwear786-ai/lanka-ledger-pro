# Item size choice and mixed invoice headings

# Voice assistant
- [x] Add fast, saved-record lookups for outstanding balances, cheque numbers, Art Nos and size/location stock; verified signed-in balances, both cheque types, actual AJ105 sizes, warehouse follow-up and a real AI natural-language balance question without changing records.
- [x] Add spoken and typed commands, replies, and fast direct navigation within existing permissions.
- [x] Use AI to prepare invoice/order details from saved customers, items and prices; require review before saving.
- [x] Support stock and daily summary enquiries; keep unsupported edits/deletes/sends behind existing screens.
- [x] Deploy and test real AI summaries, Romanized Sinhala stock enquiry, invoice draft through the existing form, simulated final speech transcript and mobile layout; six assistant tests pass.

Physical microphone recognition and device speech voices require a supported browser and microphone permission; only transcript handling was simulated. No invoice was saved during verification. Arbitrary edits, deletions and automatic sending are not implemented by the assistant.

# Summary tile detail pages
- [x] Add Print and Download PDF to daily invoice, order, collection and low-stock details; verify all four saved downloads, filtered records and totals, print invocation and content, rendered PDF and phone layout.
- [x] Open the remaining Store and Office summary cards with matching records and verify signed-in navigation (78 active items, 8 company actions, matching personal item-change count, back navigation and phone width).
- [x] Make invoice, order, collection and low-stock summary tiles open their matching details.
- [x] Preserve workspace permissions and match today's dates and low-stock thresholds to the summary counts.
- [x] Verify all four Sales links and counts while signed in, test daily lists with saved documents on their recorded dates, and check mobile width and stock search.

# Fixed invoice email format
- [x] Create a reusable branded invoice email with customer, dates, line items, totals and attachment notice.
- [x] Route standard and reviewed AI invoice messages through the same template using saved invoice details.
- [x] Deploy the sender and preview; verify desktop/mobile rendering, input-safety tests and the signed-in invoice Send action with email delivery intercepted.

Actual invoice email delivery remains blocked by sender-domain DNS verification; no customer email was sent during testing.

# Same-day fuel fill-ups
- [x] Make separate same-day fuel amount and odometer entries easy to add, preserve their order, and verify saving and reopening (5,000 + 3,000; readings 12,000 and 12,150).


- [x] Add size range choice when creating and editing inventory items.
- [x] Show every selected range stacked in invoice create and edit headings.
- [x] Show the same stacked ranges in invoice preview.
- [x] Run size tests and verify item selection and mixed-invoice headings while signed in, with temporary browser-only item fixtures and no saved records.

# Return Note size-aware quantities

- [x] Label returned-pair inputs with each item's actual sizes and preserve range metadata when editing.
- [x] Recalculate totals and prevent unused sizes or range switches from misassigning quantities.
- [x] Run size tests and verify creation, preview and reopening of a Return Note.

# VORTEX branding and email setup

- [x] Replace the former brand name in app pages and documents.
- [x] Complete email infrastructure, authentication templates and handler deployment for notify.masterfootwear.lk.
- [x] Verify the updated name and email setup.

Email activation is waiting on external DNS verification; the authentication handler is deployed.

# Supplier payment presentation
- [x] Display cheque details as compact labeled rows, not raw JSON.
- [x] Add an individual payment Preview action and verify it with saved data.
- [x] Preserve the instruction to complete future domain-linking requests using prior context; no new domain-linking action was requested here.

# AI-written document messages
- [x] Add "Write message with AI" to the Send menu of invoices, orders, bills, receipts and return notes (language, tone, recipient notes).
- [x] Send the reviewed message by email (PDF attached) or WhatsApp.
- [ ] Automatic WhatsApp sending without opening the WhatsApp app waits on the owner connecting a WhatsApp Business account.
