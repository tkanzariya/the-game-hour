import { useEffect, useState } from 'react'

/** Opens a UPI app with our ID filled in. No amount: the payer types what was agreed. */
export function upiPayLink(upiId: string, payeeName: string): string {
  return `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&cu=INR`
}

/** The QR code for a piece of text, drawn in the browser. Nothing is sent anywhere. */
export function useQrImage(text: string): string | undefined {
  const [image, setImage] = useState<string>()

  useEffect(() => {
    let current = true
    import('qrcode')
      .then((QRCode) => QRCode.toDataURL(text, { margin: 1, width: 480 }))
      .then((url) => current && setImage(url))
      .catch(() => undefined)
    return () => {
      current = false
    }
  }, [text])

  return image
}

/** Copy buttons: `label` gives the button its words before and after the tap. */
export function useCopy() {
  const [copied, setCopied] = useState<{ value: string; ok: boolean }>()

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied({ value, ok: true })
    } catch {
      setCopied({ value, ok: false })
    }
  }

  const label = (value: string, text: string) =>
    copied?.value !== value ? text : copied.ok ? 'Copied' : 'Press and hold to copy'

  return { copy, label }
}
