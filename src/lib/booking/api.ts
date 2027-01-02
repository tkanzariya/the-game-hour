import bookingForm from '@/data/content/booking-form.json'
import type { BookingDetails, EventCategory } from './types'

export function getBookingFormContent() {
  return bookingForm
}

export function getBookingTitle(category: EventCategory | null): string {
  if (category === 'corporate') return bookingForm.titles.corporate
  if (category === 'social') return bookingForm.titles.social
  return bookingForm.titles.chooser
}

/** Why a booking did not go through. `kind` decides what the visitor is told and offered. */
export type BookingFailureKind =
  | 'validation'
  | 'upload'
  | 'too_large'
  | 'database'
  | 'server'
  | 'payload'
  | 'network'
  | 'timeout'
  | 'response'

export type BookingFailure = {
  ok: false
  error: string
  fields?: Record<string, string>
  kind: BookingFailureKind
  /** Short code the visitor can quote; the same code is in the problem log. */
  ref: string
  /** Not the visitor's doing, so the page offers help from the team. */
  support: boolean
}

export type BookingSubmitResult =
  | { ok: true; bookingId: string | number }
  | BookingFailure

type ServerReply = {
  ok?: boolean
  bookingId?: string | number
  error?: string
  fields?: Record<string, string>
  kind?: string
  ref?: string
  support?: boolean
}

const BOOKINGS_URL = import.meta.env.VITE_BOOKINGS_API_URL ?? '/cms/api/bookings.php'
const PROBLEM_REPORT_URL = '/cms/api/problem-report.php'
const SUBMIT_TIMEOUT_MS = 120_000
const REF_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

const NETWORK_MESSAGE =
  'We could not reach our server. Please check your internet connection and try again.'
const TIMEOUT_MESSAGE =
  'The upload is taking too long. Please check your connection and try again.'
const RESPONSE_MESSAGE =
  'We could not save your booking because of a problem on our side. Please try again in a minute. If it keeps happening, contact us and we will book it for you.'

const SERVER_KINDS: BookingFailureKind[] = [
  'validation',
  'upload',
  'too_large',
  'database',
  'server',
  'payload',
]

/** A code made here for failures the server never saw (it is sent to the log with the report). */
function newRef(): string {
  const bytes = new Uint8Array(5)
  crypto.getRandomValues(bytes)
  return `BK-${Array.from(bytes, (b) => REF_ALPHABET[b % REF_ALPHABET.length]).join('')}`
}

/** Tell the problem log about a failure the server could not log itself. Never throws. */
function reportProblem(
  failure: BookingFailure,
  details: BookingDetails,
  extra: { status?: number; replyStart?: string; screenshotKb?: number },
): void {
  try {
    void fetch(PROBLEM_REPORT_URL, {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ref: failure.ref,
        kind: failure.kind,
        message: failure.error,
        contact: {
          name: details.contact_name,
          phone: details.phone,
          email: details.email,
        },
        category: details.event_category,
        event_date: details.event_date,
        status: extra.status ?? 0,
        reply_start: extra.replyStart ?? '',
        screenshot_kb: extra.screenshotKb ?? 0,
      }),
    }).catch(() => undefined)
  } catch {
    // The report is best effort.
  }
}

type Reply = { status: number; text: string }

/** XMLHttpRequest because fetch cannot say how much of an upload has gone. */
function upload(
  url: string,
  body: FormData,
  onProgress?: (sent: number) => void,
): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('POST', url)
    request.timeout = SUBMIT_TIMEOUT_MS
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total)
    }
    request.upload.onload = () => onProgress?.(1)
    request.onload = () =>
      resolve({ status: request.status, text: request.responseText })
    request.ontimeout = () => reject(new DOMException('Timed out', 'TimeoutError'))
    request.onerror = request.onabort = () => reject(new Error('Network error'))
    request.send(body)
  })
}

export async function submitBooking(
  details: BookingDetails,
  screenshot: File,
  onProgress?: (sent: number) => void,
): Promise<BookingSubmitResult> {
  const form = new FormData()
  form.append(
    'payload',
    JSON.stringify({
      ...details,
      participant_count: Number(details.participant_count),
      terms_accepted: true,
    }),
  )
  form.append('payment_screenshot', screenshot)

  const screenshotKb = Math.round(screenshot.size / 1024)
  let res: Reply
  try {
    res = await upload(BOOKINGS_URL, form, onProgress)
  } catch (err) {
    const timedOut = err instanceof DOMException && err.name === 'TimeoutError'
    const failure: BookingFailure = {
      ok: false,
      kind: timedOut ? 'timeout' : 'network',
      error: timedOut ? TIMEOUT_MESSAGE : NETWORK_MESSAGE,
      ref: newRef(),
      support: true,
    }
    reportProblem(failure, details, { screenshotKb })
    return failure
  }
  const raw = res.text

  let data: ServerReply | null
  try {
    data = JSON.parse(raw) as ServerReply | null
  } catch {
    data = null
  }

  if (data === null || typeof data !== 'object') {
    // Something in front of our code answered (a web server or firewall error page, or a crash).
    const failure: BookingFailure = {
      ok: false,
      kind: 'response',
      error: RESPONSE_MESSAGE,
      ref: newRef(),
      support: true,
    }
    reportProblem(failure, details, {
      status: res.status,
      replyStart: raw.replace(/\s+/g, ' ').slice(0, 160),
      screenshotKb,
    })
    return failure
  }

  if (res.status < 200 || res.status >= 300 || !data.ok) {
    const kind = SERVER_KINDS.includes(data.kind as BookingFailureKind)
      ? (data.kind as BookingFailureKind)
      : 'validation'
    return {
      ok: false,
      error: data.error ?? RESPONSE_MESSAGE,
      fields:
        data.fields && Object.keys(data.fields).length > 0 ? data.fields : undefined,
      kind,
      ref: data.ref ?? '',
      support: Boolean(data.support),
    }
  }

  return { ok: true, bookingId: data.bookingId ?? '' }
}
