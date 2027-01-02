import { useState, useSyncExternalStore } from 'react'
import { upiPayLink, useCopy, useQrImage } from '@/hooks/useUpi'
import { getBookingFormContent } from '@/lib/booking/api'
import { cn } from '@/utils/cn'

/** A computer has a mouse and no UPI app to open. */
const COMPUTER = '(pointer: fine)'

function watchDevice(changed: () => void) {
  const query = window.matchMedia(COMPUTER)
  query.addEventListener('change', changed)
  return () => query.removeEventListener('change', changed)
}

type Method = 'app' | 'id' | 'qr' | 'bank'

/**
 * The ways to pay. Only the chosen one is shown. `onLeave` runs when the payer takes something with
 * them to their payment app.
 */
export function PaymentOptions({ onLeave }: { onLeave?: () => void }) {
  const { upiId, upiPayeeName, bank } = getBookingFormContent().payment
  const link = upiPayLink(upiId, upiPayeeName)
  const qr = useQrImage(link)
  const { copy, label } = useCopy()
  const computer = useSyncExternalStore(
    watchDevice,
    () => window.matchMedia(COMPUTER).matches,
    () => false,
  )
  const [chosen, setChosen] = useState<Method>()

  const methods: { id: Method; label: string }[] = computer
    ? [
        { id: 'qr', label: 'QR code' },
        { id: 'id', label: 'UPI ID' },
        { id: 'bank', label: 'Bank transfer' },
      ]
    : [
        { id: 'app', label: 'UPI app' },
        { id: 'qr', label: 'QR code' },
        { id: 'bank', label: 'Bank' },
      ]
  const method = methods.some((item) => item.id === chosen) ? chosen! : methods[0].id

  function take(value: string) {
    onLeave?.()
    void copy(value)
  }

  const copyButton = (value: string, what: string) => (
    <button
      type="button"
      className="btn shrink-0 btn-sm"
      aria-label={`Copy ${what}`}
      onClick={() => take(value)}
    >
      {label(value, 'Copy')}
    </button>
  )

  const idRow = (
    <div className="flex w-full min-w-0 items-center justify-between gap-3 rounded-box bg-base-200 p-3 text-left">
      <div className="min-w-0">
        <p className="text-xs text-base-content/70 uppercase">UPI ID</p>
        <p className="font-semibold break-all select-all">{upiId}</p>
      </div>
      {copyButton(upiId, 'UPI ID')}
    </div>
  )

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <div className="join w-full" role="group" aria-label="Way to pay">
        {methods.map((item) => (
          <button
            key={item.id}
            type="button"
            className={cn(
              'btn join-item flex-1 px-2',
              method === item.id && 'btn-neutral',
            )}
            aria-pressed={method === item.id}
            onClick={() => setChosen(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {method === 'app' ? (
        <div className="flex min-w-0 flex-col items-center gap-3 text-center">
          <a className="btn w-full btn-lg btn-secondary" href={link} onClick={onLeave}>
            Pay with UPI app
          </a>
          <p className="text-sm text-base-content/70">
            Declined? Copy our UPI ID and pay from inside your app.
          </p>
          {idRow}
        </div>
      ) : null}

      {method === 'id' ? (
        <div className="flex min-w-0 flex-col gap-3">
          <p className="text-sm">
            Open any UPI app on your phone, choose to pay a UPI ID and enter this one.
          </p>
          {idRow}
        </div>
      ) : null}

      {method === 'qr' ? (
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="aspect-square w-52 rounded-box border border-base-300 bg-white p-2">
            {qr ? (
              <img src={qr} alt={`UPI QR code for ${upiId}`} className="w-full" />
            ) : null}
          </div>
          <p className="text-sm text-base-content/70">
            {computer
              ? 'Scan with any UPI app on your phone.'
              : 'Scan this with another phone.'}
          </p>
        </div>
      ) : null}

      {method === 'bank' ? (
        <dl className="min-w-0 divide-y divide-base-300">
          {[
            { name: 'Bank', value: bank.name },
            { name: 'Name', value: bank.accountName },
            { name: 'Account number', value: bank.accountNumber, copyable: true },
            { name: 'IFSC', value: bank.ifsc, copyable: true },
          ].map((row) => (
            <div
              key={row.name}
              className="flex items-center justify-between gap-3 py-2.5"
            >
              <div className="min-w-0">
                <dt className="text-xs text-base-content/70 uppercase">{row.name}</dt>
                <dd className="font-semibold break-words select-all">{row.value}</dd>
              </div>
              {row.copyable ? copyButton(row.value, row.name) : null}
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  )
}
