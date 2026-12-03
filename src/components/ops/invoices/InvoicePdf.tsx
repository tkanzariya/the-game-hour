import {
  Document,
  Font,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from '@react-pdf/renderer'
import type { ReactNode } from 'react'
import montserratMedium from '@expo-google-fonts/montserrat/500Medium/Montserrat_500Medium.ttf?url'
import montserratRegular from '@expo-google-fonts/montserrat/400Regular/Montserrat_400Regular.ttf?url'
import montserratSemiBold from '@expo-google-fonts/montserrat/600SemiBold/Montserrat_600SemiBold.ttf?url'
import poppinsBold from '@expo-google-fonts/poppins/700Bold/Poppins_700Bold.ttf?url'
import poppinsSemiBold from '@expo-google-fonts/poppins/600SemiBold/Poppins_600SemiBold.ttf?url'
import {
  GST_HALF_PERCENT,
  GST_PERCENT,
  clockTime,
  hoursLabel,
  inr,
  invoiceDate,
  longDate,
  type InvoicePayments,
  type InvoiceTotals,
} from '@/lib/ops/invoice'
import type { InvoiceProfile } from '@/lib/ops/types'
import { BRAND, FONT } from './invoiceTheme'

Font.register({
  family: FONT.heading,
  fonts: [
    { src: poppinsSemiBold, fontWeight: 600 },
    { src: poppinsBold, fontWeight: 700 },
  ],
})
Font.register({
  family: FONT.body,
  fonts: [
    { src: montserratRegular, fontWeight: 400 },
    { src: montserratMedium, fontWeight: 500 },
    { src: montserratSemiBold, fontWeight: 600 },
  ],
})
// Keep words whole (names, amounts), except very long ones such as an email address,
// which may break after @ . _ - or every 20 characters so they cannot run out of their box.
Font.registerHyphenationCallback((word) => {
  if (word.length <= 24) return [word]
  return word
    .split(/(?<=[@._-])/)
    .flatMap((part) => (part.length > 20 ? (part.match(/.{1,20}/g) ?? [part]) : [part]))
})

/** Everything the invoice shows. Built by buildInvoiceModel(), so the PDF and the preview cannot disagree. */
export type InvoicePdfModel = {
  profile: InvoiceProfile
  number: string
  /** yyyy-mm-dd */
  date: string
  bill: { name: string; address: string; phone: string; email: string }
  event: { date: string; time: string }
  item: { name: string; hours: number | null }
  /** False when GST is switched off: no tax table, no GSTIN. */
  gst: boolean
  totals: InvoiceTotals
  payments: InvoicePayments
  logo: string
  signature: string | null
  /** UPI QR code as an image, only when something is still due. */
  qr: string | null
}

const s = StyleSheet.create({
  page: {
    fontFamily: FONT.body,
    fontSize: 8.6,
    color: BRAND.text,
    paddingTop: 40,
    paddingBottom: 30,
    paddingHorizontal: 36,
    lineHeight: 1.45,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 9,
    backgroundColor: BRAND.navy,
  },
  topAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 150,
    height: 9,
    backgroundColor: BRAND.violet,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 60, height: 58 },
  title: {
    fontFamily: FONT.heading,
    fontSize: 27,
    fontWeight: 700,
    color: BRAND.navy,
    letterSpacing: 1.5,
    lineHeight: 1,
  },
  company: { fontSize: 9.5, color: BRAND.muted, marginTop: 5 },
  meta: { alignItems: 'flex-end', gap: 6 },
  metaItem: { alignItems: 'flex-end' },
  metaLabel: {
    fontFamily: FONT.heading,
    fontSize: 7,
    fontWeight: 600,
    color: BRAND.violetDeep,
    letterSpacing: 1.2,
  },
  metaValue: {
    fontFamily: FONT.heading,
    fontSize: 11.5,
    fontWeight: 600,
    color: BRAND.navy,
  },
  rule: {
    height: 2,
    backgroundColor: BRAND.violet,
    marginTop: 14,
    marginBottom: 14,
    width: 44,
  },
  info: { flexDirection: 'row', gap: 12 },
  card: {
    flex: 1,
    backgroundColor: BRAND.light,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  cardLabel: {
    fontFamily: FONT.heading,
    fontSize: 7,
    fontWeight: 700,
    color: BRAND.violetDeep,
    letterSpacing: 1.3,
    marginBottom: 5,
  },
  strong: { fontWeight: 600, color: BRAND.navy },
  line: { fontSize: 8.6, color: BRAND.text },
  eventRow: { flexDirection: 'row', gap: 4 },
  tableHead: {
    flexDirection: 'row',
    backgroundColor: BRAND.navy,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginTop: 16,
  },
  th: {
    fontFamily: FONT.heading,
    fontSize: 7,
    fontWeight: 600,
    color: BRAND.white,
    letterSpacing: 0.9,
  },
  thMuted: {
    fontFamily: FONT.heading,
    fontSize: 7,
    fontWeight: 600,
    color: BRAND.muted,
    letterSpacing: 0.9,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: BRAND.line,
    alignItems: 'center',
  },
  taxHead: {
    flexDirection: 'row',
    backgroundColor: BRAND.violetSoft,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: BRAND.line,
  },
  taxRow: {
    flexDirection: 'row',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: BRAND.line,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  tableEnd: { borderBottomLeftRadius: 8, borderBottomRightRadius: 8 },
  cNo: { width: '12%' },
  cDesc: { width: '40%' },
  cPrice: { width: '17%', textAlign: 'right' },
  cQty: { width: '13%', textAlign: 'right' },
  cAmount: { width: '18%', textAlign: 'right' },
  cTax: { width: '20%', textAlign: 'right' },
  num: { fontFamily: FONT.heading, fontWeight: 600, color: BRAND.navy },
  middle: { flexDirection: 'row', gap: 22, marginTop: 14 },
  terms: { flex: 1 },
  sectionTitle: {
    fontFamily: FONT.heading,
    fontSize: 7,
    fontWeight: 700,
    color: BRAND.violetDeep,
    letterSpacing: 1.3,
    marginBottom: 5,
  },
  termLine: { fontSize: 7.8, color: BRAND.muted, marginBottom: 3 },
  panel: { width: 232 },
  panelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderColor: BRAND.line,
  },
  panelLabel: { fontSize: 8.6, color: BRAND.text, maxWidth: 150 },
  panelValue: {
    fontFamily: FONT.heading,
    fontSize: 8.8,
    fontWeight: 600,
    color: BRAND.navy,
  },
  due: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: BRAND.violet,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 8,
  },
  dueLabel: {
    fontFamily: FONT.heading,
    fontSize: 8.6,
    fontWeight: 600,
    color: BRAND.white,
  },
  dueValue: {
    fontFamily: FONT.heading,
    fontSize: 15,
    fontWeight: 700,
    color: BRAND.white,
  },
  bottom: { flexDirection: 'row', gap: 14, marginTop: 16, alignItems: 'stretch' },
  payCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: BRAND.line,
    borderRadius: 8,
    padding: 12,
  },
  payLine: { flexDirection: 'row', marginBottom: 3 },
  payKey: { width: 92, fontSize: 8.2, color: BRAND.muted },
  payVal: { flex: 1, fontSize: 8.2, fontWeight: 600, color: BRAND.navy },
  qrCard: {
    width: 138,
    borderWidth: 1,
    borderColor: BRAND.line,
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  qr: { width: 92, height: 92 },
  qrTitle: {
    fontFamily: FONT.heading,
    fontSize: 8,
    fontWeight: 600,
    color: BRAND.navy,
    marginTop: 5,
    textAlign: 'center',
  },
  qrSub: { fontSize: 7, color: BRAND.muted, textAlign: 'center' },
  signCard: {
    width: 140,
    alignItems: 'center',
    justifyContent: 'flex-end',
    padding: 6,
  },
  signature: { width: 110, height: 44, objectFit: 'contain' },
  signRule: {
    width: 120,
    height: 1,
    backgroundColor: BRAND.navy,
    marginTop: 3,
    marginBottom: 4,
  },
  signName: {
    fontFamily: FONT.heading,
    fontSize: 8.8,
    fontWeight: 600,
    color: BRAND.navy,
  },
  signRole: { fontSize: 7.2, color: BRAND.muted },
  footer: {
    marginTop: 'auto',
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: BRAND.line,
    fontSize: 7.8,
    color: BRAND.muted,
    textAlign: 'center',
  },
  stampWrap: {
    position: 'absolute',
    top: 330,
    left: 104,
    transform: 'rotate(-18deg)',
    opacity: 0.2,
    borderWidth: 9,
    borderColor: BRAND.stamp,
    borderRadius: 22,
    paddingVertical: 4,
    paddingHorizontal: 34,
    alignItems: 'center',
  },
  stampText: {
    fontFamily: FONT.heading,
    fontSize: 104,
    fontWeight: 700,
    color: BRAND.stamp,
    letterSpacing: 6,
    lineHeight: 1.15,
  },
  stampSub: {
    fontFamily: FONT.heading,
    fontSize: 15,
    fontWeight: 700,
    color: BRAND.stamp,
    letterSpacing: 3,
    marginBottom: 8,
  },
})

function Line({ children, strong }: { children: ReactNode; strong?: boolean }) {
  return <Text style={strong ? [s.line, s.strong] : s.line}>{children}</Text>
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.metaItem}>
      <Text style={s.metaLabel}>{label}</Text>
      <Text style={s.metaValue}>{value}</Text>
    </View>
  )
}

function PayLine({ label, value }: { label: string; value: string }) {
  if (!value) return null
  return (
    <View style={s.payLine}>
      <Text style={s.payKey}>{label}</Text>
      <Text style={s.payVal}>{value}</Text>
    </View>
  )
}

export function InvoiceDocument({ model }: { model: InvoicePdfModel }) {
  const { profile, totals, payments } = model
  const paid = payments.state === 'paid'
  const terms = profile.terms
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const hasBank = Boolean(
    profile.bank_name ||
    profile.bank_account_number ||
    profile.bank_ifsc ||
    profile.upi_id,
  )
  const contact = [profile.phone, profile.email].filter(Boolean).join(', ')
  const paidOn = payments.balanceDate ?? payments.advanceDate
  const title = `Invoice ${model.number}`

  return (
    <Document
      title={title}
      author={profile.company_name}
      subject={`${title} for ${model.bill.name}`}
    >
      <Page size="A4" style={s.page}>
        <View style={s.topBar} fixed />
        <View style={s.topAccent} fixed />

        <View style={s.header}>
          <View style={s.brand}>
            <Image src={model.logo} style={s.logo} />
            <View>
              <Text style={s.title}>INVOICE</Text>
              <Text style={s.company}>{profile.company_name}</Text>
            </View>
          </View>
          <View style={s.meta}>
            <MetaItem label="INVOICE NUMBER" value={model.number} />
            <MetaItem label="DATE" value={invoiceDate(model.date)} />
          </View>
        </View>
        <View style={s.rule} />

        <View style={s.info}>
          <View style={s.card}>
            <Text style={s.cardLabel}>FROM</Text>
            <Line strong>{profile.company_name}</Line>
            {profile.email ? <Line>{profile.email}</Line> : null}
            {profile.phone ? <Line>{profile.phone}</Line> : null}
            {model.gst && profile.gstin ? <Line>GSTIN: {profile.gstin}</Line> : null}
          </View>
          <View style={s.card}>
            <Text style={s.cardLabel}>BILL TO</Text>
            <Line strong>{model.bill.name}</Line>
            {model.bill.address ? <Line>{model.bill.address}</Line> : null}
            {model.bill.phone ? <Line>{model.bill.phone}</Line> : null}
            {model.bill.email ? <Line>{model.bill.email}</Line> : null}
          </View>
          <View style={s.card}>
            <Text style={s.cardLabel}>EVENT DETAILS</Text>
            <View style={s.eventRow}>
              <Text style={[s.line, s.strong]}>Event Date:</Text>
              <Text style={s.line}>{longDate(model.event.date)}</Text>
            </View>
            {model.event.time ? (
              <View style={s.eventRow}>
                <Text style={[s.line, s.strong]}>Event Time:</Text>
                <Text style={s.line}>{clockTime(model.event.time)}</Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={s.tableHead}>
          <Text style={[s.th, s.cNo]}>ITEM NO.</Text>
          <Text style={[s.th, s.cDesc]}>DESCRIPTION</Text>
          <Text style={[s.th, s.cPrice]}>PRICE</Text>
          <Text style={[s.th, s.cQty]}>QTY</Text>
          <Text style={[s.th, s.cAmount]}>AMOUNT</Text>
        </View>
        <View style={model.gst ? s.tableRow : [s.tableRow, s.tableEnd]}>
          <Text style={[s.line, s.cNo]}>1</Text>
          <Text style={[s.line, s.strong, s.cDesc]}>{model.item.name}</Text>
          <Text style={[s.line, s.num, s.cPrice]}>{inr(totals.taxable)}</Text>
          <Text style={[s.line, s.cQty]}>{hoursLabel(model.item.hours)}</Text>
          <Text style={[s.line, s.num, s.cAmount]}>{inr(totals.taxable)}</Text>
        </View>

        {model.gst ? (
          <>
            <View style={s.taxHead}>
              <Text style={[s.thMuted, s.cTax]}>TAXABLE VALUE</Text>
              <Text style={[s.thMuted, s.cTax]}>CGST ({GST_HALF_PERCENT}%)</Text>
              <Text style={[s.thMuted, s.cTax]}>SGST ({GST_HALF_PERCENT}%)</Text>
              <Text style={[s.thMuted, s.cTax]}>TOTAL TAX ({GST_PERCENT}%)</Text>
              <Text style={[s.thMuted, s.cTax]}>TOTAL</Text>
            </View>
            <View style={s.taxRow}>
              <Text style={[s.line, s.cTax]}>{inr(totals.taxable)}</Text>
              <Text style={[s.line, s.cTax]}>{inr(totals.cgst)}</Text>
              <Text style={[s.line, s.cTax]}>{inr(totals.sgst)}</Text>
              <Text style={[s.line, s.cTax]}>{inr(totals.totalTax)}</Text>
              <Text style={[s.line, s.num, s.cTax]}>{inr(totals.total)}</Text>
            </View>
          </>
        ) : null}

        <View style={s.middle}>
          <View style={s.terms}>
            {terms.length > 0 ? (
              <>
                <Text style={s.sectionTitle}>TERMS &amp; CONDITIONS</Text>
                {terms.map((line, index) => (
                  <Text key={index} style={s.termLine}>
                    {index + 1}. {line}
                  </Text>
                ))}
              </>
            ) : null}
          </View>
          <View style={s.panel}>
            <View style={s.panelRow}>
              <Text style={s.panelLabel}>
                {model.gst ? 'Total (including GST)' : 'Total'}
              </Text>
              <Text style={s.panelValue}>{inr(totals.total)}</Text>
            </View>
            {payments.advance > 0 ? (
              <View style={s.panelRow}>
                <Text style={s.panelLabel}>
                  Advance received
                  {payments.advanceDate ? ` on ${longDate(payments.advanceDate)}` : ''}
                </Text>
                <Text style={s.panelValue}>-{inr(payments.advance)}</Text>
              </View>
            ) : null}
            {payments.balance > 0 ? (
              <View style={s.panelRow}>
                <Text style={s.panelLabel}>
                  Balance received
                  {payments.balanceDate ? ` on ${longDate(payments.balanceDate)}` : ''}
                </Text>
                <Text style={s.panelValue}>-{inr(payments.balance)}</Text>
              </View>
            ) : null}
            {payments.advance > 0 && payments.balance > 0 ? (
              <View style={s.panelRow}>
                <Text style={s.panelLabel}>Amount paid</Text>
                <Text style={s.panelValue}>-{inr(payments.paid)}</Text>
              </View>
            ) : null}
            <View style={s.due}>
              <Text style={s.dueLabel}>Final due amount</Text>
              <Text style={s.dueValue}>{inr(payments.due)}</Text>
            </View>
          </View>
        </View>

        <View style={s.bottom}>
          {hasBank ? (
            <View style={s.payCard}>
              <Text style={s.sectionTitle}>PAYMENT INFORMATION</Text>
              <PayLine label="UPI ID" value={profile.upi_id} />
              <PayLine label="Bank" value={profile.bank_name} />
              <PayLine label="Name" value={profile.bank_account_name} />
              <PayLine label="Account number" value={profile.bank_account_number} />
              <PayLine label="IFSC" value={profile.bank_ifsc} />
            </View>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          {model.qr ? (
            <View style={s.qrCard}>
              <Image src={model.qr} style={s.qr} />
              <Text style={s.qrTitle}>Scan to pay {inr(payments.due)}</Text>
              <Text style={s.qrSub}>Any UPI app</Text>
            </View>
          ) : null}
          <View style={s.signCard}>
            {model.signature ? (
              <Image src={model.signature} style={s.signature} />
            ) : (
              <View style={{ height: 44 }} />
            )}
            <View style={s.signRule} />
            {profile.signatory ? (
              <Text style={s.signName}>{profile.signatory}</Text>
            ) : null}
            <Text style={s.signRole}>Authorised signatory</Text>
          </View>
        </View>

        <Text style={s.footer}>
          For questions concerning this invoice, please contact: {contact}
          {profile.website ? `  |  ${profile.website}` : ''}
        </Text>

        {paid ? (
          <View style={s.stampWrap} fixed>
            <Text style={s.stampText}>PAID</Text>
            {paidOn ? (
              <Text style={s.stampSub}>RECEIVED {longDate(paidOn).toUpperCase()}</Text>
            ) : null}
          </View>
        ) : null}
      </Page>
    </Document>
  )
}
