import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  GST_HALF_PERCENT,
  GST_PERCENT,
  clockTime,
  hoursLabel,
  inr,
  invoiceDate,
  longDate,
} from '@/lib/ops/invoice'
import type { InvoicePdfModel } from './InvoicePdf'
import { BRAND, FONT, PAGE } from './invoiceTheme'

/** CSS pixels per point: the preview is laid out in points, like the PDF. */
const PX_PER_PT = 96 / 72
const PAGE_PX = { width: PAGE.width * PX_PER_PT, height: PAGE.height * PX_PER_PT }

const pt = (n: number) => `${n}pt`
const heading = `'${FONT.heading}', sans-serif`
const body = `'${FONT.body}', sans-serif`

const caption: CSSProperties = {
  fontFamily: heading,
  fontSize: pt(7),
  fontWeight: 700,
  color: BRAND.violetDeep,
  letterSpacing: pt(1.3),
  marginBottom: pt(5),
}

const card: CSSProperties = {
  flex: 1,
  minWidth: 0,
  background: BRAND.light,
  borderRadius: pt(8),
  padding: `${pt(10)} ${pt(12)}`,
  overflowWrap: 'anywhere',
}

const strong: CSSProperties = { fontWeight: 600, color: BRAND.navy }
const num: CSSProperties = { fontFamily: heading, fontWeight: 600, color: BRAND.navy }
const edge = `${pt(1)} solid ${BRAND.line}`

const th: CSSProperties = {
  fontFamily: heading,
  fontSize: pt(7),
  fontWeight: 600,
  letterSpacing: pt(0.9),
}

const ITEM_COLUMNS: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '12% 40% 17% 13% 18%',
  alignItems: 'center',
  padding: `0 ${pt(10)}`,
}

const TAX_COLUMNS: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(5, 20%)',
  textAlign: 'right',
  padding: `0 ${pt(10)}`,
}

const right: CSSProperties = { textAlign: 'right' }

/**
 * The invoice drawn as a web page, matching the PDF (InvoicePdf.tsx): change the two together.
 * Scales to the width it is given, so it reads the same on a phone and a laptop.
 */
export function InvoicePreview({ model }: { model: InvoicePdfModel }) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const observer = new ResizeObserver(([entry]) => {
      setScale(Math.min(1.15, entry.contentRect.width / PAGE_PX.width))
    })
    observer.observe(frame)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={frameRef} className="w-full">
      <div
        className="mx-auto overflow-hidden"
        style={{ width: PAGE_PX.width * scale, height: PAGE_PX.height * scale }}
      >
        <div
          role="document"
          aria-label={`Invoice ${model.number} preview`}
          className="border-base-300 border shadow-md"
          style={{
            width: pt(PAGE.width),
            height: pt(PAGE.height),
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          <Sheet model={model} />
        </div>
      </div>
    </div>
  )
}

function Sheet({ model }: { model: InvoicePdfModel }) {
  const { profile, totals, payments } = model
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

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: BRAND.white,
        color: BRAND.text,
        fontFamily: body,
        fontSize: pt(8.6),
        lineHeight: 1.45,
        display: 'flex',
        flexDirection: 'column',
        padding: `${pt(40)} ${pt(36)} ${pt(30)}`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: '0 0 auto 0',
          height: pt(9),
          background: BRAND.navy,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: pt(150),
          height: pt(9),
          background: BRAND.violet,
        }}
      />

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: pt(12) }}>
          <img src={model.logo} alt="" style={{ width: pt(60), height: pt(58) }} />
          <div>
            <div
              style={{
                fontFamily: heading,
                fontSize: pt(27),
                fontWeight: 700,
                color: BRAND.navy,
                letterSpacing: pt(1.5),
                lineHeight: 1,
              }}
            >
              INVOICE
            </div>
            <div style={{ fontSize: pt(9.5), color: BRAND.muted, marginTop: pt(5) }}>
              {profile.company_name}
            </div>
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: pt(6),
            textAlign: 'right',
          }}
        >
          <Meta label="INVOICE NUMBER" value={model.number} />
          <Meta label="DATE" value={invoiceDate(model.date)} />
        </div>
      </div>
      <div
        style={{
          height: pt(2),
          width: pt(44),
          background: BRAND.violet,
          margin: `${pt(14)} 0`,
          flexShrink: 0,
        }}
      />

      <div style={{ display: 'flex', gap: pt(12) }}>
        <div style={card}>
          <div style={caption}>FROM</div>
          <div style={strong}>{profile.company_name}</div>
          {profile.email ? <div>{profile.email}</div> : null}
          {profile.phone ? <div>{profile.phone}</div> : null}
          {model.gst && profile.gstin ? <div>GSTIN: {profile.gstin}</div> : null}
        </div>
        <div style={card}>
          <div style={caption}>BILL TO</div>
          <div style={strong}>{model.bill.name}</div>
          {model.bill.address ? (
            <div style={{ whiteSpace: 'pre-line' }}>{model.bill.address}</div>
          ) : null}
          {model.bill.phone ? <div>{model.bill.phone}</div> : null}
          {model.bill.email ? <div>{model.bill.email}</div> : null}
        </div>
        <div style={card}>
          <div style={caption}>EVENT DETAILS</div>
          <div>
            <span style={strong}>Event Date:</span> {longDate(model.event.date)}
          </div>
          {model.event.time ? (
            <div>
              <span style={strong}>Event Time:</span> {clockTime(model.event.time)}
            </div>
          ) : null}
        </div>
      </div>

      <div
        style={{
          ...ITEM_COLUMNS,
          ...th,
          background: BRAND.navy,
          color: BRAND.white,
          borderRadius: `${pt(8)} ${pt(8)} 0 0`,
          paddingTop: pt(8),
          paddingBottom: pt(8),
          marginTop: pt(16),
        }}
      >
        <div>ITEM NO.</div>
        <div>DESCRIPTION</div>
        <div style={right}>PRICE</div>
        <div style={right}>QTY</div>
        <div style={right}>AMOUNT</div>
      </div>
      <div
        style={{
          ...ITEM_COLUMNS,
          border: edge,
          borderTop: 'none',
          borderRadius: model.gst ? 0 : `0 0 ${pt(8)} ${pt(8)}`,
          paddingTop: pt(12),
          paddingBottom: pt(12),
        }}
      >
        <div>1</div>
        <div style={{ ...strong, overflowWrap: 'anywhere' }}>{model.item.name}</div>
        <div style={{ ...num, ...right }}>{inr(totals.taxable)}</div>
        <div style={right}>{hoursLabel(model.item.hours)}</div>
        <div style={{ ...num, ...right }}>{inr(totals.taxable)}</div>
      </div>

      {model.gst ? (
        <>
          <div
            style={{
              ...TAX_COLUMNS,
              ...th,
              color: BRAND.muted,
              background: BRAND.violetSoft,
              borderLeft: edge,
              borderRight: edge,
              paddingTop: pt(6),
              paddingBottom: pt(6),
            }}
          >
            <div>TAXABLE VALUE</div>
            <div>CGST ({GST_HALF_PERCENT}%)</div>
            <div>SGST ({GST_HALF_PERCENT}%)</div>
            <div>TOTAL TAX ({GST_PERCENT}%)</div>
            <div>TOTAL</div>
          </div>
          <div
            style={{
              ...TAX_COLUMNS,
              border: edge,
              borderTop: 'none',
              borderRadius: `0 0 ${pt(8)} ${pt(8)}`,
              paddingTop: pt(9),
              paddingBottom: pt(9),
            }}
          >
            <div>{inr(totals.taxable)}</div>
            <div>{inr(totals.cgst)}</div>
            <div>{inr(totals.sgst)}</div>
            <div>{inr(totals.totalTax)}</div>
            <div style={num}>{inr(totals.total)}</div>
          </div>
        </>
      ) : null}

      <div style={{ display: 'flex', gap: pt(22), marginTop: pt(14) }}>
        <div style={{ flex: 1 }}>
          {terms.length > 0 ? (
            <>
              <div style={caption}>TERMS &amp; CONDITIONS</div>
              {terms.map((line, index) => (
                <div
                  key={index}
                  style={{ fontSize: pt(7.8), color: BRAND.muted, marginBottom: pt(3) }}
                >
                  {index + 1}. {line}
                </div>
              ))}
            </>
          ) : null}
        </div>
        <div style={{ width: pt(232) }}>
          <PanelRow
            label={model.gst ? 'Total (including GST)' : 'Total'}
            value={inr(totals.total)}
          />
          {payments.advance > 0 ? (
            <PanelRow
              label={`Advance received${payments.advanceDate ? ` on ${longDate(payments.advanceDate)}` : ''}`}
              value={`-${inr(payments.advance)}`}
            />
          ) : null}
          {payments.balance > 0 ? (
            <PanelRow
              label={`Balance received${payments.balanceDate ? ` on ${longDate(payments.balanceDate)}` : ''}`}
              value={`-${inr(payments.balance)}`}
            />
          ) : null}
          {payments.advance > 0 && payments.balance > 0 ? (
            <PanelRow label="Amount paid" value={`-${inr(payments.paid)}`} />
          ) : null}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: BRAND.violet,
              color: BRAND.white,
              borderRadius: pt(8),
              padding: `${pt(10)} ${pt(12)}`,
              marginTop: pt(8),
              fontFamily: heading,
            }}
          >
            <span style={{ fontWeight: 600 }}>Final due amount</span>
            <span style={{ fontWeight: 700, fontSize: pt(15) }}>
              {inr(payments.due)}
            </span>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          gap: pt(14),
          marginTop: pt(16),
          alignItems: 'stretch',
        }}
      >
        {hasBank ? (
          <div style={{ flex: 1, border: edge, borderRadius: pt(8), padding: pt(12) }}>
            <div style={caption}>PAYMENT INFORMATION</div>
            <PayLine label="UPI ID" value={profile.upi_id} />
            <PayLine label="Bank" value={profile.bank_name} />
            <PayLine label="Name" value={profile.bank_account_name} />
            <PayLine label="Account number" value={profile.bank_account_number} />
            <PayLine label="IFSC" value={profile.bank_ifsc} />
          </div>
        ) : (
          <div style={{ flex: 1 }} />
        )}
        {model.qr ? (
          <div
            style={{
              width: pt(138),
              border: edge,
              borderRadius: pt(8),
              padding: pt(10),
              textAlign: 'center',
            }}
          >
            <img
              src={model.qr}
              alt="UPI payment QR code"
              style={{ width: pt(92), height: pt(92), margin: '0 auto' }}
            />
            <div style={{ ...num, fontSize: pt(8), marginTop: pt(5) }}>
              Scan to pay {inr(payments.due)}
            </div>
            <div style={{ fontSize: pt(7), color: BRAND.muted }}>Any UPI app</div>
          </div>
        ) : null}
        <div
          style={{
            width: pt(140),
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'flex-end',
            padding: pt(6),
          }}
        >
          {model.signature ? (
            <img
              src={model.signature}
              alt="Signature"
              style={{ width: pt(110), height: pt(44), objectFit: 'contain' }}
            />
          ) : (
            <div style={{ height: pt(44) }} />
          )}
          <div
            style={{
              width: pt(120),
              height: pt(1),
              background: BRAND.navy,
              margin: `${pt(3)} 0 ${pt(4)}`,
            }}
          />
          {profile.signatory ? (
            <div style={{ ...num, fontSize: pt(8.8) }}>{profile.signatory}</div>
          ) : null}
          <div style={{ fontSize: pt(7.2), color: BRAND.muted }}>
            Authorised signatory
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: 'auto',
          paddingTop: pt(10),
          borderTop: edge,
          fontSize: pt(7.8),
          color: BRAND.muted,
          textAlign: 'center',
        }}
      >
        For questions concerning this invoice, please contact: {contact}
        {profile.website ? `  |  ${profile.website}` : ''}
      </div>

      {payments.state === 'paid' ? (
        <div
          aria-label="Paid"
          style={{
            position: 'absolute',
            top: pt(330),
            left: pt(104),
            transform: 'rotate(-18deg)',
            opacity: 0.2,
            border: `${pt(9)} solid ${BRAND.stamp}`,
            borderRadius: pt(22),
            padding: `${pt(4)} ${pt(34)}`,
            color: BRAND.stamp,
            fontFamily: heading,
            fontWeight: 700,
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <div style={{ fontSize: pt(104), letterSpacing: pt(6), lineHeight: 1.15 }}>
            PAID
          </div>
          {paidOn ? (
            <div
              style={{ fontSize: pt(15), letterSpacing: pt(3), marginBottom: pt(8) }}
            >
              RECEIVED {longDate(paidOn).toUpperCase()}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function Meta({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <div
        style={{
          fontFamily: heading,
          fontSize: pt(7),
          fontWeight: 600,
          color: BRAND.violetDeep,
          letterSpacing: pt(1.2),
        }}
      >
        {label}
      </div>
      <div style={{ ...num, fontSize: pt(11.5) }}>{value}</div>
    </div>
  )
}

function PanelRow({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: pt(8),
        padding: `${pt(5)} 0`,
        borderBottom: edge,
      }}
    >
      <span style={{ maxWidth: pt(150) }}>{label}</span>
      <span style={num}>{value}</span>
    </div>
  )
}

function PayLine({ label, value }: { label: string; value: string }) {
  if (!value) return null
  return (
    <div style={{ display: 'flex', marginBottom: pt(3), fontSize: pt(8.2) }}>
      <span style={{ width: pt(92), color: BRAND.muted }}>{label}</span>
      <span style={{ flex: 1, ...strong, overflowWrap: 'anywhere' }}>{value}</span>
    </div>
  )
}
