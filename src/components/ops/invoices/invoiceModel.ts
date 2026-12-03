import logo from '@/assets/images/branding/logo-dark.png'
import {
  computePayments,
  computeTotals,
  upiLink,
  type InvoicePayments,
  type InvoiceTotals,
} from '@/lib/ops/invoice'
import { gameEventTypeLabel } from '@/lib/ops/gameOptions'
import type { InvoiceInput, InvoiceProfile, OpsEventDetail } from '@/lib/ops/types'
import type { InvoicePdfModel } from './InvoicePdf'

/** "Birthday Game" for a birthday, "Corporate Game" for a corporate event, and so on. */
export function defaultItemName(eventType: string | null | undefined): string {
  if (!eventType) return ''
  const label = gameEventTypeLabel(eventType)
  return /game/i.test(label) ? label : `${label} Game`
}

/** Typed amount as a number, 0 while it is empty or not a number yet. */
export function amountOf(value: string): number {
  const n = Number(value)
  return value.trim() !== '' && Number.isFinite(n) && n >= 0 ? n : 0
}

export type InvoiceFigures = {
  totals: InvoiceTotals
  payments: InvoicePayments
}

/** The numbers shown on the page and printed on the PDF: one calculation for both. */
export function invoiceFigures(
  form: InvoiceInput,
  event: OpsEventDetail,
): InvoiceFigures {
  const totals = computeTotals(form.gst_mode, amountOf(form.amount))
  return { totals, payments: computePayments(totals.total, event) }
}

async function qrDataUrl(text: string): Promise<string | null> {
  try {
    const QRCode = await import('qrcode')
    return await QRCode.toDataURL(text, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 420,
      color: { dark: '#000000', light: '#ffffff' },
    })
  } catch {
    return null
  }
}

/** Collects everything the PDF prints. The QR code carries the amount still due. */
export async function buildInvoiceModel(args: {
  profile: InvoiceProfile
  event: OpsEventDetail
  form: InvoiceInput
  signature: string | null
}): Promise<InvoicePdfModel> {
  const { profile, event, form, signature } = args
  const { totals, payments } = invoiceFigures(form, event)
  const link = upiLink(
    profile.upi_id,
    profile.upi_name || profile.bank_account_name || profile.company_name,
    payments.due,
    form.invoice_number,
  )
  const hours = Number(form.hours)
  return {
    profile,
    number: form.invoice_number,
    date: form.invoice_date,
    bill: {
      name: form.bill_name.trim(),
      address: form.bill_address.trim(),
      phone: form.bill_phone.trim(),
      email: form.bill_email.trim(),
    },
    event: { date: event.event_date, time: event.event_time },
    item: {
      name: form.item_name.trim(),
      hours:
        form.hours.trim() !== '' && Number.isFinite(hours) && hours > 0 ? hours : null,
    },
    gst: form.gst_mode !== 'none',
    totals,
    payments,
    logo,
    signature,
    qr: link ? await qrDataUrl(link) : null,
  }
}
