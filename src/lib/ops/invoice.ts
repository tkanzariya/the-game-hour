/**
 * Invoice rules: GST split, payments and the prefilled email.
 * Pure functions with no imports, so scripts/test-invoice-math.mjs can run them directly.
 * All money is worked out in paise (whole numbers) so totals never drift by a fraction.
 */

export const GST_PERCENT = 18
export const GST_HALF_PERCENT = GST_PERCENT / 2

/**
 * inclusive: the event price already contains GST. exclusive: GST is added on top of the price.
 * none: GST is switched off for this invoice, so the price is simply the total.
 */
export type GstMode = 'inclusive' | 'exclusive' | 'none'

export type PaymentState = 'unpaid' | 'advance' | 'paid'

const toPaise = (rupees: number): number => Math.round(rupees * 100)
const toRupees = (paise: number): number => paise / 100

/** numerator / denominator rounded to the nearest whole number, halves up, using whole numbers only (same as the server). */
const halfUp = (numerator: number, denominator: number): number =>
  Math.floor((2 * numerator + denominator) / (2 * denominator))

export type InvoiceTotals = {
  taxable: number
  cgst: number
  sgst: number
  totalTax: number
  total: number
}

/**
 * GST included: `amount` is the event price (the total). CGST and SGST are 9/118 of it each and the
 * taxable value is what is left, so taxable + CGST + SGST is exactly the event price.
 * GST added: `amount` is the taxable value and the total is that plus 9% and 9%.
 */
export function computeTotals(mode: GstMode, amount: number): InvoiceTotals {
  const paise = Math.max(0, toPaise(amount))
  if (mode === 'none') {
    return {
      taxable: toRupees(paise),
      cgst: 0,
      sgst: 0,
      totalTax: 0,
      total: toRupees(paise),
    }
  }
  if (mode === 'inclusive') {
    const half = halfUp(paise * GST_HALF_PERCENT, 100 + GST_PERCENT)
    return {
      taxable: toRupees(paise - 2 * half),
      cgst: toRupees(half),
      sgst: toRupees(half),
      totalTax: toRupees(2 * half),
      total: toRupees(paise),
    }
  }
  const half = halfUp(paise * GST_HALF_PERCENT, 100)
  return {
    taxable: toRupees(paise),
    cgst: toRupees(half),
    sgst: toRupees(half),
    totalTax: toRupees(2 * half),
    total: toRupees(paise + 2 * half),
  }
}

/** The payment fields of an event that the invoice reads. */
export type EventPayments = {
  advance_amount: number | null
  advance_payment_date: string | null
  advance_payment_completed: boolean
  full_payment_amount: number | null
  full_payment_date: string | null
  full_payment_completed: boolean
}

export type InvoicePayments = {
  state: PaymentState
  advance: number
  advanceDate: string | null
  balance: number
  balanceDate: string | null
  paid: number
  due: number
  /** Full payment is marked received but the recorded amounts do not add up to the total. */
  mismatch: boolean
}

export function computePayments(total: number, event: EventPayments): InvoicePayments {
  const totalPaise = toPaise(total)
  const advancePaise = event.advance_payment_completed
    ? toPaise(event.advance_amount ?? 0)
    : 0
  let balancePaise = 0
  if (event.full_payment_completed) {
    balancePaise =
      event.full_payment_amount != null
        ? toPaise(event.full_payment_amount)
        : Math.max(0, totalPaise - advancePaise)
  }
  const paidPaise = advancePaise + balancePaise
  const duePaise = Math.max(0, totalPaise - paidPaise)

  let state: PaymentState = 'unpaid'
  if (totalPaise > 0 && duePaise === 0) state = 'paid'
  else if (paidPaise > 0) state = 'advance'

  return {
    state,
    advance: toRupees(advancePaise),
    advanceDate: advancePaise > 0 ? event.advance_payment_date : null,
    balance: toRupees(balancePaise),
    balanceDate: balancePaise > 0 ? event.full_payment_date : null,
    paid: toRupees(paidPaise),
    due: toRupees(duePaise),
    mismatch: event.full_payment_completed && duePaise !== 0,
  }
}

/** INV_ + year + month + at least two digits, for example INV_20261101. */
export const INVOICE_NUMBER_PATTERN = /^INV_\d{6}\d{2,}$/

export function isValidInvoiceNumber(value: string): boolean {
  return INVOICE_NUMBER_PATTERN.test(value)
}

/** "1.5" becomes "1.5 Hr". Hours only describe the booking, they never change the total. */
export function hoursLabel(hours: number | null | undefined): string {
  if (hours == null || !Number.isFinite(hours) || hours <= 0) return '-'
  return `${Number.isInteger(hours) ? hours : hours.toString()} Hr`
}

/** 2026-09-10 becomes 10/09/2026. */
export function invoiceDate(ymd: string | null | undefined): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd ?? '')
  return match ? `${match[3]}/${match[2]}/${match[1]}` : ''
}

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

/** 2026-09-23 becomes "23 Sep 2026". */
export function longDate(ymd: string | null | undefined): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd ?? '')
  if (!match) return ''
  return `${Number(match[3])} ${MONTHS[Number(match[2]) - 1] ?? ''} ${match[1]}`
}

/** 17:30 or 17:30:00 becomes "05:30 PM". */
export function clockTime(value: string | null | undefined): string {
  const match = /^(\d{1,2}):(\d{2})/.exec(value ?? '')
  if (!match) return ''
  const hour = Number(match[1])
  const hour12 = hour % 12 === 0 ? 12 : hour % 12
  return `${String(hour12).padStart(2, '0')}:${match[2]} ${hour >= 12 ? 'PM' : 'AM'}`
}

/** Indian digit grouping, paise only when there are some: 9440 becomes 9,440 and 991.53 stays 991.53. */
export function inr(value: number): string {
  const paise = toPaise(value)
  const whole = Math.trunc(Math.abs(paise) / 100)
  const fraction = Math.abs(paise) % 100
  const digits = String(whole)
  const last3 = digits.slice(-3)
  const rest = digits.slice(0, -3)
  const grouped = rest
    ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}`
    : last3
  const text = fraction ? `${grouped}.${String(fraction).padStart(2, '0')}` : grouped
  return `${paise < 0 ? '-' : ''}₹${text}`
}

/**
 * UPI payment link for the QR code. Amount and invoice number are filled in so the customer
 * only has to confirm. Returns null when nothing is due or no UPI ID is set.
 */
export function upiLink(
  upiId: string,
  payeeName: string,
  amountDue: number,
  invoiceNumber: string,
): string | null {
  if (!upiId.trim() || amountDue <= 0) return null
  const params = new URLSearchParams({
    pa: upiId.trim(),
    pn: payeeName.trim() || 'The Game Hour',
    am: amountDue.toFixed(2),
    cu: 'INR',
    tn: invoiceNumber,
  })
  return `upi://pay?${params.toString().replace(/\+/g, '%20')}`
}

export type EmailDraftInput = {
  customerName: string
  invoiceNumber: string
  itemName: string
  eventDate: string
  eventTime: string
  total: number
  payments: InvoicePayments
  companyName: string
  signatory: string
  phone: string
  /** False when GST is switched off, so the message does not mention it. Defaults to true. */
  gst?: boolean
}

const gstNote = (input: EmailDraftInput): string =>
  input.gst === false ? '' : ` (including ${GST_PERCENT}% GST)`

/** The prefilled subject and message. The sender can edit both before sending. */
export function emailDraft(input: EmailDraftInput): { subject: string; body: string } {
  const first = input.customerName.trim().split(/\s+/)[0] || 'there'
  const when = [longDate(input.eventDate), clockTime(input.eventTime)]
    .filter(Boolean)
    .join(' at ')
  const item = input.itemName.trim() || 'event'
  const { payments } = input
  const lines: string[] = [`Hi ${first},`, '']

  if (payments.state === 'paid') {
    lines.push(
      `Thank you! We have received your full payment for your ${item}${when ? ` on ${when}` : ''}.`,
      '',
      `Please find your paid invoice ${input.invoiceNumber} attached for your records.`,
    )
  } else if (payments.state === 'advance') {
    lines.push(
      `Thank you for your advance of ${inr(payments.advance)}${
        payments.advanceDate ? ` received on ${longDate(payments.advanceDate)}` : ''
      }.`,
      '',
      `Please find invoice ${input.invoiceNumber} attached for your ${item}${when ? ` on ${when}` : ''}.`,
      `The remaining balance of ${inr(payments.due)} is due on completion of the event.`,
    )
  } else {
    lines.push(
      `Thank you for booking ${input.companyName} for your ${item}${when ? ` on ${when}` : ''}.`,
      '',
      `Please find invoice ${input.invoiceNumber} attached. The total is ${inr(input.total)}${gstNote(input)}.`,
      'A 50% advance confirms your booking, and the balance is due on completion of the event.',
    )
  }
  if (payments.state !== 'paid') {
    lines.push('', 'Payment details and a UPI QR code are on the invoice.')
  }
  lines.push(
    '',
    'If you have any questions, just reply to this email' +
      (input.phone ? ` or call ${input.phone}.` : '.'),
    '',
    'Warm regards,',
    input.signatory || input.companyName,
    input.companyName,
  )

  const prefix =
    payments.state === 'paid'
      ? 'Paid invoice'
      : payments.state === 'advance'
        ? 'Invoice'
        : 'Invoice'
  return {
    subject: `${prefix} ${input.invoiceNumber} | ${input.companyName}${when ? ` | ${longDate(input.eventDate)}` : ''}`,
    body: lines.join('\n'),
  }
}

/** Digits for a wa.me link: a 10-digit Indian number gets 91 in front. Empty when it cannot be a phone number. */
export function whatsappNumber(phone: string): string {
  let digits = phone.replace(/\D+/g, '')
  if (digits.length === 10) digits = `91${digits}`
  return digits.length >= 11 && digits.length <= 15 ? digits : ''
}

/** wa.me opens WhatsApp with the message ready. Without a valid number it opens the chat picker. */
export function whatsappLink(phone: string, text: string): string {
  const number = whatsappNumber(phone)
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`
}

export function mailtoLink(to: string, subject: string, body: string): string {
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

/** Gmail in the browser, with the message ready. Works without a mail app being set up. */
export function gmailLink(to: string, subject: string, body: string): string {
  const query = new URLSearchParams({ view: 'cm', fs: '1', to, su: subject, body })
  return `https://mail.google.com/mail/?${query.toString().replace(/\+/g, '%20')}`
}

/** A short message for WhatsApp. The PDF goes with it as a file, so the text stays brief. */
export function whatsappDraft(input: EmailDraftInput): string {
  const first = input.customerName.trim().split(/\s+/)[0] || 'there'
  const item = input.itemName.trim() || 'event'
  const when = [longDate(input.eventDate), clockTime(input.eventTime)]
    .filter(Boolean)
    .join(' at ')
  const { payments } = input
  const lines: string[] = [`Hi ${first},`, '']
  if (payments.state === 'paid') {
    lines.push(
      `Thank you! We have received your full payment of ${inr(input.total)} for your ${item}${when ? ` on ${when}` : ''}.`,
      `Your paid invoice ${input.invoiceNumber} is attached.`,
    )
  } else if (payments.state === 'advance') {
    lines.push(
      `Thank you for your advance of ${inr(payments.advance)}.`,
      `Invoice ${input.invoiceNumber} for your ${item}${when ? ` on ${when}` : ''} is attached.`,
      `Balance due on completion: ${inr(payments.due)}.`,
    )
  } else {
    lines.push(
      `Invoice ${input.invoiceNumber} for your ${item}${when ? ` on ${when}` : ''} is attached.`,
      `Total: ${inr(input.total)}${gstNote(input)}.`,
      'A 50% advance confirms your booking.',
    )
  }
  lines.push('', `${input.companyName}${input.phone ? `, ${input.phone}` : ''}`)
  return lines.join('\n')
}

export const CHANNEL_LABEL: Record<'email' | 'whatsapp' | 'mailto' | 'gmail', string> =
  {
    email: 'Emailed',
    whatsapp: 'Opened in WhatsApp',
    mailto: 'Opened in email app',
    gmail: 'Opened in Gmail',
  }
