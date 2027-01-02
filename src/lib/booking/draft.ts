import { emptyBookingDetails, type BookingDetails, type EventCategory } from './types'

/**
 * What has been typed into the booking form, kept on the visitor's own device so they can carry on
 * after a reload or after closing the browser. Nothing is saved on our side until the payment
 * screenshot is submitted.
 */
const KEY = 'tgh-booking-draft'
/** Set when the payer leaves to pay, so the upload is waiting for them when they come back. */
export const PAYING_KEY = 'tgh-paying'
/** Set once they are at the upload, so a reload does not send them back to the payment options. */
export const PAID_KEY = 'tgh-paid'
/** It holds a name, phone and address, so it is not kept for ever. */
const KEEP_FOR_MS = 7 * 24 * 60 * 60 * 1000

export type BookingDraft = { details: BookingDetails; step: 1 | 2 }

export function readBookingDraft(category: EventCategory): BookingDraft | null {
  try {
    const draft = JSON.parse(localStorage.getItem(KEY) ?? 'null') as
      | (BookingDraft & { savedAt: number })
      | null
    if (!draft) return null
    if (!(Date.now() - draft.savedAt < KEEP_FOR_MS)) {
      clearBookingDraft()
      return null
    }
    if (draft.details?.event_category !== category) return null
    return {
      details: { ...emptyBookingDetails(category), ...draft.details },
      step: draft.step === 2 ? 2 : 1,
    }
  } catch {
    return null
  }
}

export function saveBookingDraft(draft: BookingDraft) {
  // An untouched form must not replace something typed earlier.
  const typed = Object.entries(draft.details).some(
    ([field, value]) => field !== 'event_category' && Boolean(value),
  )
  if (!typed) return
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...draft, savedAt: Date.now() }))
  } catch {
    // Private browsing or full storage: the form still works, it just is not remembered.
  }
}

export function clearBookingDraft() {
  try {
    for (const key of [KEY, PAYING_KEY, PAID_KEY]) localStorage.removeItem(key)
  } catch {
    // Nothing was stored.
  }
}

export function hasFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) !== null
  } catch {
    return false
  }
}

export function setFlag(key: string, on: boolean) {
  try {
    if (on) localStorage.setItem(key, '1')
    else localStorage.removeItem(key)
  } catch {
    // Not remembered, which only means one more tap later.
  }
}
