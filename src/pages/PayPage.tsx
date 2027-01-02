import { Seo } from '@/components/Seo'
import { PageTop, SiteButton } from '@/components/site'
import { ROUTES } from '@/constants/routes'
import { upiPayLink, useCopy, useQrImage } from '@/hooks/useUpi'
import { getBookingFormContent } from '@/lib/booking/api'
import { getContactInfo } from '@/lib/content/company'
import { SITE } from '@/utils/constants'
import { buildSeo } from '@/utils/seo'

/**
 * The link we send when someone has to pay. It carries no amount: the payer types what was agreed.
 * Not listed in search or the menu.
 */
export default function PayPage() {
  const { upiId, upiPayeeName, bank } = getBookingFormContent().payment
  const link = upiPayLink(upiId, upiPayeeName)
  const qr = useQrImage(link)
  const { copy, label } = useCopy()

  const whatsapp = `${getContactInfo().whatsappUrl}?text=${encodeURIComponent(
    'Hi The Game Hour, I have made a payment. Here is the screenshot.',
  )}`

  return (
    <>
      <Seo
        {...buildSeo({
          title: 'Pay The Game Hour',
          description: 'Pay The Game Hour by UPI or bank transfer.',
          canonical: `${SITE.url}${ROUTES.pay}`,
          noIndex: true,
        })}
      />
      <PageTop
        compact
        title="Pay by UPI"
        text={`Your app should show the name ${upiPayeeName}.`}
      />

      <section className="g-sec g-pay" aria-label="Payment details">
        <div className="g-wrap g-pay-in">
          <div>
            <h2>Our UPI ID</h2>
            <p className="g-pay-id">{upiId}</p>
            <div className="g-actions">
              <button type="button" className="g-btn" onClick={() => copy(upiId)}>
                {label(upiId, 'Copy UPI ID')}
              </button>
              <a className="g-btn g-btn-line g-upi-app" href={link}>
                Pay with UPI app
              </a>
            </div>
            <ol>
              <li>Copy the UPI ID.</li>
              <li>
                Open Google Pay, PhonePe or any UPI app and choose to pay a UPI ID.
              </li>
              <li>Paste it, check the name and enter the amount.</li>
              <li>Send us the screenshot.</li>
            </ol>
            <SiteButton href={whatsapp} outline>
              Send screenshot on WhatsApp
            </SiteButton>
          </div>

          <div>
            <h2>Scan to pay</h2>
            <p>Reading this on a computer? Scan the code with your phone.</p>
            <div className="g-pay-qr">
              {qr ? <img src={qr} alt={`UPI QR code for ${upiId}`} /> : null}
            </div>
            <h2>Bank transfer</h2>
            <dl>
              <div>
                <dt>Bank</dt>
                <dd>{bank.name}</dd>
              </div>
              <div>
                <dt>Name</dt>
                <dd>{bank.accountName}</dd>
              </div>
              {[
                ['Account', bank.accountNumber],
                ['IFSC', bank.ifsc],
              ].map(([name, value]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>
                    {value}
                    <button
                      type="button"
                      className="g-link"
                      onClick={() => copy(value)}
                    >
                      {label(value, 'Copy')}
                    </button>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </>
  )
}
