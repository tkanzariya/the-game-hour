/**
 * Checks the invoice money rules against the two real invoices and some edge cases.
 * Run: node --experimental-strip-types scripts/test-invoice-math.mjs
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  clockTime,
  gmailLink,
  mailtoLink,
  whatsappDraft,
  whatsappLink,
  whatsappNumber,
  computePayments,
  computeTotals,
  emailDraft,
  hoursLabel,
  inr,
  invoiceDate,
  isValidInvoiceNumber,
  longDate,
  upiLink,
} from '../src/lib/ops/invoice.ts'

let checks = 0
const ok = (name, fn) => {
  fn()
  checks += 1
  console.log(`ok  ${name}`)
}

ok('GST added: Customer A (8,000 + 18% = 9,440)', () => {
  assert.deepEqual(computeTotals('exclusive', 8000), {
    taxable: 8000,
    cgst: 720,
    sgst: 720,
    totalTax: 1440,
    total: 9440,
  })
})

ok('GST included: Customer B (13,000 total)', () => {
  const t = computeTotals('inclusive', 13000)
  assert.equal(t.total, 13000)
  assert.equal(t.cgst, 991.53)
  assert.equal(t.sgst, 991.53)
  assert.equal(t.taxable, 11016.94)
  assert.equal(Math.round((t.taxable + t.cgst + t.sgst) * 100), 1300000)
})

ok('GST included always adds back to the event price exactly', () => {
  for (let price = 0; price <= 200000; price += 137) {
    const t = computeTotals('inclusive', price)
    assert.equal(
      Math.round((t.taxable + t.cgst + t.sgst) * 100),
      price * 100,
      `price ${price}`,
    )
    assert.equal(t.cgst, t.sgst)
  }
  for (const price of [999.99, 1234.5, 7777.77, 0.01]) {
    const t = computeTotals('inclusive', price)
    assert.equal(
      Math.round((t.taxable + t.cgst + t.sgst) * 100),
      Math.round(price * 100),
    )
  }
})

ok('GST added always splits the tax equally', () => {
  for (let base = 0; base <= 100000; base += 113) {
    const t = computeTotals('exclusive', base)
    assert.equal(t.cgst, t.sgst)
    assert.equal(Math.round((t.taxable + t.totalTax) * 100), Math.round(t.total * 100))
  }
})

ok('GST switched off: the price is the total and there is no tax', () => {
  assert.deepEqual(computeTotals('none', 8000), {
    taxable: 8000,
    cgst: 0,
    sgst: 0,
    totalTax: 0,
    total: 8000,
  })
  assert.equal(computeTotals('none', 999.99).total, 999.99)
})

const event = (over = {}) => ({
  advance_amount: null,
  advance_payment_date: null,
  advance_payment_completed: false,
  full_payment_amount: null,
  full_payment_date: null,
  full_payment_completed: false,
  ...over,
})

ok('no payment yet is unpaid', () => {
  const p = computePayments(9440, event())
  assert.equal(p.state, 'unpaid')
  assert.equal(p.due, 9440)
  assert.equal(p.paid, 0)
})

ok('advance received: Customer A (2,740 paid, 6,700 due)', () => {
  const p = computePayments(
    9440,
    event({
      advance_amount: 2740,
      advance_payment_completed: true,
      advance_payment_date: '2026-09-01',
    }),
  )
  assert.equal(p.state, 'advance')
  assert.equal(p.paid, 2740)
  assert.equal(p.due, 6700)
})

ok('advance entered but not marked received is ignored', () => {
  const p = computePayments(9440, event({ advance_amount: 2740 }))
  assert.equal(p.state, 'unpaid')
})

ok('fully paid: Customer B (4,750 advance + 8,250 balance)', () => {
  const p = computePayments(
    13000,
    event({
      advance_amount: 4750,
      advance_payment_completed: true,
      advance_payment_date: '2026-10-15',
      full_payment_amount: 8250,
      full_payment_completed: true,
      full_payment_date: '2026-11-01',
    }),
  )
  assert.equal(p.state, 'paid')
  assert.equal(p.paid, 13000)
  assert.equal(p.due, 0)
  assert.equal(p.mismatch, false)
})

ok('full payment received without an amount means the balance was paid', () => {
  const p = computePayments(
    13000,
    event({
      advance_amount: 4750,
      advance_payment_completed: true,
      full_payment_completed: true,
    }),
  )
  assert.equal(p.state, 'paid')
  assert.equal(p.balance, 8250)
})

ok('full payment marked received but amounts fall short is flagged', () => {
  const p = computePayments(
    13000,
    event({
      advance_amount: 4750,
      advance_payment_completed: true,
      full_payment_amount: 8000,
      full_payment_completed: true,
    }),
  )
  assert.equal(p.state, 'advance')
  assert.equal(p.due, 250)
  assert.equal(p.mismatch, true)
})

ok('invoice numbers', () => {
  assert.equal(isValidInvoiceNumber('INV_20261101'), true)
  assert.equal(isValidInvoiceNumber('INV_20260904'), true)
  assert.equal(isValidInvoiceNumber('INV_202611100'), true)
  assert.equal(isValidInvoiceNumber('INV_2026111'), false)
  assert.equal(isValidInvoiceNumber('inv_20261101'), false)
})

ok('formatting', () => {
  assert.equal(inr(9440), '₹9,440')
  assert.equal(inr(991.53), '₹991.53')
  assert.equal(inr(1983.06), '₹1,983.06')
  assert.equal(inr(125000), '₹1,25,000')
  assert.equal(inr(0), '₹0')
  assert.equal(hoursLabel(1.5), '1.5 Hr')
  assert.equal(hoursLabel(2), '2 Hr')
  assert.equal(hoursLabel(null), '-')
  assert.equal(invoiceDate('2026-09-10'), '10/09/2026')
  assert.equal(longDate('2026-09-23'), '23 Sep 2026')
  assert.equal(clockTime('17:30:00'), '05:30 PM')
  assert.equal(clockTime('00:15'), '12:15 AM')
})

ok('UPI link carries the amount due', () => {
  const link = upiLink('pay@bank', 'Some Name', 6700, 'INV_20260904')
  assert.equal(
    link,
    'upi://pay?pa=pay%40bank&pn=Some%20Name&am=6700.00&cu=INR&tn=INV_20260904',
  )
  assert.equal(upiLink('pay@bank', 'x', 0, 'INV_1'), null)
  assert.equal(upiLink('', 'x', 100, 'INV_1'), null)
})

ok('email drafts for each payment state', () => {
  const base = {
    customerName: 'Asha Patel',
    invoiceNumber: 'INV_20260904',
    itemName: 'Society Game Festival',
    eventDate: '2026-09-23',
    eventTime: '17:30:00',
    total: 9440,
    companyName: 'The Game Hour',
    signatory: 'Test Signatory',
    phone: '+91 9924007700',
  }
  const unpaid = emailDraft({ ...base, payments: computePayments(9440, event()) })
  assert.match(unpaid.body, /^Hi Asha,/)
  assert.match(unpaid.body, /₹9,440/)
  assert.match(unpaid.subject, /INV_20260904/)
  const advance = emailDraft({
    ...base,
    payments: computePayments(
      9440,
      event({
        advance_amount: 2740,
        advance_payment_completed: true,
        advance_payment_date: '2026-09-01',
      }),
    ),
  })
  assert.match(advance.body, /₹2,740 received on 1 Sep 2026/)
  assert.match(advance.body, /₹6,700 is due/)
  const paid = emailDraft({
    ...base,
    total: 13000,
    payments: computePayments(13000, event({ full_payment_completed: true })),
  })
  assert.match(paid.body, /full payment/)
  assert.match(paid.subject, /^Paid invoice/)
})

ok('WhatsApp, Gmail and mail app links', () => {
  assert.equal(whatsappNumber('99240 07700'), '919924007700')
  assert.equal(whatsappNumber('+91 99240 07700'), '919924007700')
  assert.equal(whatsappNumber('12345'), '')
  assert.equal(whatsappNumber(''), '')
  assert.equal(
    whatsappLink('9924007700', 'Hi there'),
    'https://wa.me/919924007700?text=Hi%20there',
  )
  assert.equal(whatsappLink('', 'Hi'), 'https://wa.me/?text=Hi')
  assert.equal(
    mailtoLink('a@b.co', 'Invoice 1', 'Line one\nLine two'),
    'mailto:a@b.co?subject=Invoice%201&body=Line%20one%0ALine%20two',
  )
  const gmail = gmailLink('a@b.co', 'Invoice 1', 'Hello there')
  assert.match(
    gmail,
    /^https:\/\/mail\.google\.com\/mail\/\?view=cm&fs=1&to=a%40b\.co&su=Invoice%201&body=Hello%20there$/,
  )
})

ok('WhatsApp messages for each payment state', () => {
  const base = {
    customerName: 'Asha Patel',
    invoiceNumber: 'INV_20260904',
    itemName: 'Birthday Game',
    eventDate: '2026-09-23',
    eventTime: '17:30:00',
    total: 9440,
    companyName: 'The Game Hour',
    signatory: 'Test Signatory',
    phone: '+91 9924007700',
  }
  const unpaid = whatsappDraft({ ...base, payments: computePayments(9440, event()) })
  assert.match(unpaid, /^Hi Asha,/)
  assert.match(unpaid, /Total: ₹9,440 \(including 18% GST\)/)
  const noGst = whatsappDraft({
    ...base,
    gst: false,
    payments: computePayments(9440, event()),
  })
  assert.match(noGst, /Total: ₹9,440\./)
  assert.doesNotMatch(noGst, /GST/)
  assert.doesNotMatch(
    emailDraft({ ...base, gst: false, payments: computePayments(9440, event()) }).body,
    /GST/,
  )
  const advance = whatsappDraft({
    ...base,
    payments: computePayments(
      9440,
      event({ advance_amount: 2740, advance_payment_completed: true }),
    ),
  })
  assert.match(advance, /advance of ₹2,740/)
  assert.match(advance, /Balance due on completion: ₹6,700/)
  const paid = whatsappDraft({
    ...base,
    payments: computePayments(9440, event({ full_payment_completed: true })),
  })
  assert.match(paid, /full payment of ₹9,440/)
})

ok('browser and server split GST identically', () => {
  const php = spawnSync('php', ['scripts/test-invoice-math.php'], { encoding: 'utf8' })
  if (php.status !== 0 || !php.stdout.trim().startsWith('[')) {
    console.log('    (skipped: php could not run scripts/test-invoice-math.php)')
    return
  }
  const rows = JSON.parse(php.stdout)
  const paise = (rupees) => Math.round(rupees * 100)
  for (const [mode, amountPaise, taxable, cgst, sgst, total] of rows) {
    const t = computeTotals(mode, amountPaise / 100)
    assert.deepEqual(
      [paise(t.taxable), paise(t.cgst), paise(t.sgst), paise(t.total)],
      [taxable, cgst, sgst, total],
      `${mode} ${amountPaise}`,
    )
  }
  console.log(`    (${rows.length} amounts compared)`)
})

console.log(`\n${checks} groups passed`)
