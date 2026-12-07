# Invoice Builder Plan

Built from the two invoices the owner uses today (INV_20260904 with an advance paid, and INV_20261101 fully paid with a PAID stamp). Details on the invoice stay the same, the design is cleaned up.

Update the checkboxes and the Log as work lands so a fresh session can continue from here.

## What the owner asked for

- An invoice builder connected to booked events (opens from an event, prefilled from it).
- Invoice number `INV_` + year + month + number of the event in that month. `INV_20261101` = 2026, month 11, event 01.
- Shows: invoice date, our company details (name, email, phone, GSTIN), bill to (customer name, customer address, not the venue, phone), event date and time.
- One item (for example "Birthday Game") with price and quantity. Quantity is the hours (for example 1.5 Hr) and does not change the total.
- Taxable value, CGST 9%, SGST 9%, total tax (18%), total.
- Event price can either include GST or have GST added:
  - Includes GST: the event price is the total, the taxable value (item price) is worked out so that taxable value + GST = event price.
  - GST added: the entered price is the taxable value, and the event price is updated to include the GST.
- Advance received is subtracted (with its date). If the full payment is received, show the fully paid invoice with a PAID stamp.
- Download as PDF. Send by email with a prefilled message.

## Decisions

| Topic | Decision |
|-------|----------|
| One invoice per event | The same invoice number is sent again as payment progresses: not paid, advance paid, fully paid. Payment state is read from the event when the PDF is made, never typed in twice. |
| Number | Month of the event date. Sequence = position of the event among that month's events (not cancelled, by date then time), or the next free number if that one is taken. Editable before the first save, then fixed. Unique. |
| Rounding, GST included | CGST = SGST = round(total x 9 / 118, 2). Taxable value = total - CGST - SGST. The total is always exactly the event price. |
| Rounding, GST added | CGST = SGST = round(taxable x 9%, 2). Total = taxable + CGST + SGST. |
| Paid | Fully paid when the event's full payment is marked received or amounts paid reach the total. Amount paid = advance (if received) + final payment (if received). |
| PDF | Made in the browser (`@react-pdf/renderer`, loaded only on the invoice page), so download and email use the same file. Fallback if it does not build with Vite 8: `pdf-lib`. |
| Email | The browser sends the finished PDF to `cms/api/ops/invoices.php`, which sends it through the existing Resend mail code as an attachment. Needs a sender address on a domain verified in Resend, otherwise Resend only delivers to the account owner. If sending fails, "Open in email app" opens a prefilled message and the PDF is downloaded to attach by hand. |
| UPI QR | Generated from the UPI ID, with the amount due and invoice number filled in. Hidden when nothing is due. |
| Bank, UPI, GSTIN, signature, terms | Entered once on an Invoice settings screen and stored in the database. Not committed to the repository (it is public). |
| Customer details | Prefilled from the event (contact name, address, phone, email), editable on the invoice. |

## Phases

- [x] 1 Money and number rules (`src/lib/ops/invoice.ts`) with a test script
- [x] 2 Server: `invoices` table (MySQL and local JSON), invoice settings, signature upload, API, email send
- [x] 3 Invoice page: form, totals preview, PDF preview, download, email
- [x] 4 PDF layout (A4): header, from and bill to, event details, item, tax table, payments, terms, payment info and QR, signature, PAID stamp
- [x] 5 Invoice settings screen
- [x] 6 Event page: Invoice button (an invoice badge on the event is not done)
- [x] 7 Test locally: all three payment states, both GST modes, email checks and error messages (real delivery needs the Resend key, not testable here)
- [x] 8 Committed and deployed. Still to do on live (owner): fill Settings, set up the email sender, then try one real invoice

## Before it works on live (owner)

1. Open Settings, then Invoice details, and fill in GSTIN, UPI ID and name, bank details, signatory name and upload the signature image. Nothing is prefilled except company name, email, phone and website, because this repository is public.
2. Email from the site needs the Resend key in `cms/config.php` (`mail.resend_api_key`) and a sender address on a domain verified in Resend (`mail.from`, for example `The Game Hour <invoices@thegamehour.com>`). With the default `onboarding@resend.dev` sender Resend only delivers to the account owner. Until then, "Open in my email app" in the email box downloads the PDF and opens a prefilled message.
3. The first time an invoice is opened on live, the server creates the `invoices` and `invoice_sends` tables (needs the database user to be allowed to create tables, as for inquiries and inventory).

## Where things are

| What | Where |
|------|-------|
| Money rules (browser) | `src/lib/ops/invoice.ts` |
| Money rules (server) | `cms_invoice_totals()` in `cms/includes/ops-invoices.php` |
| Checks | `node --experimental-strip-types scripts/test-invoice-math.mjs` (also compares browser and server over 6,840 amounts, needs `php` on the path) |
| API | `cms/api/ops/invoices.php` (event invoice, `resource=profile`, `resource=signature`, `action=send`) |
| Invoice page | `src/pages/ops/OpsInvoicePage.tsx`, route `/admin/events/:id/invoice`, Invoice button on the event page |
| PDF layout | `src/components/ops/invoices/InvoicePdf.tsx` (loaded on demand through `renderInvoicePdf.tsx`) |
| Settings | `src/components/ops/invoices/InvoiceSettings.tsx`, on the Settings page |
| Tables | `cms/sql/migrate-invoices.sql` |

## Second round (owner feedback)

- [x] Brand look: site colours (navy, violet), Poppins headings and numbers, Montserrat text
- [x] Charge GST switch, on by default. Off means no tax lines, no GSTIN and no GST wording in messages
- [x] On-screen invoice preview (`InvoicePreview.tsx`) instead of the PDF viewer. Change it together with `InvoicePdf.tsx`
- [x] Send box with three ways: email from the site (Resend), email app or Gmail, WhatsApp. The PDF is made when the box opens, so apps open straight from the click. On a computer, apps cannot receive the file from a website: it downloads and is attached by hand. Phones can share the PDF
- [x] Send history records how each one went out
- [x] Invoice badge on the event page
- [x] Settings, Email sending: sender address (default info@thegamehour.com), Resend key (or `cms/config.php`, which wins), test email
- [x] Deployed (752ecc8), signed-out checks pass
- [ ] Owner: add the Resend key on live and send a test email

## Later, not in the first version

- Invoice list page (all invoices, status, filter by month)
- Customer GSTIN on the invoice for company clients
- WhatsApp message with the invoice link
- Copy of each sent email to the owner

## Log

- 2026-12-03: Plan written from the two sample invoices.
- 2026-12-03: Built and tested locally: server (tables, settings, signature, numbering, email checks), invoice page, PDF in three states (not paid, advance, paid with stamp), both GST modes, long text, phone width. Email delivery itself not tested (no Resend key here). Pushed as 8dadac2 and deployed; signed-out checks on live pass (invoice API answers 401, site pages 200), signed-in flows not yet checked on live.
- 2026-12-03: Second round built and tested locally (GST off, brand restyle, preview, send box, badge, email settings). Real email delivery still untested: it needs the live Resend key.
