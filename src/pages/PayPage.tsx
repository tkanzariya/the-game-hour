import { Seo } from '@/components/Seo'
import { PaymentOptions } from '@/components/booking'
import { PageTop, SiteButton } from '@/components/site'
import { ROUTES } from '@/constants/routes'
import { getBookingFormContent } from '@/lib/booking/api'
import { getContactInfo } from '@/lib/content/company'
import { SITE } from '@/utils/constants'
import { buildSeo } from '@/utils/seo'

/**
 * The link we send when someone has to pay. It carries no amount: the payer types what was agreed.
 * Not listed in search or the menu.
 */
export default function PayPage() {
  const { upiPayeeName } = getBookingFormContent().payment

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
        title="Pay The Game Hour"
        text={`Your app should show the name ${upiPayeeName}.`}
      />

      <section className="g-sec" aria-label="Payment details">
        <div className="g-wrap">
          <div className="mx-auto flex w-full max-w-md flex-col items-center gap-6">
            <ol className="w-full list-inside list-decimal space-y-1 rounded-box bg-warning/20 p-3 text-sm leading-relaxed">
              <li>Pay the agreed amount in any one way below.</li>
              <li>Take a screenshot of the successful payment.</li>
              <li>Send it to us on WhatsApp.</li>
            </ol>
            <PaymentOptions />
            <SiteButton href={whatsapp} outline>
              Send screenshot on WhatsApp
            </SiteButton>
          </div>
        </div>
      </section>
    </>
  )
}
