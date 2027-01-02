import { emptyBookingDetails, type BookingDetails, type EventCategory } from './types'

/**
 * What has been typed into the booking form, kept in this browser tab only. Paying means leaving for a
 * UPI app, and phones often reload the page on the way back. Nothing is saved on our side until the
 * payment screenshot is submitted.
 */
const KEY = 'tgh-booking-draft'

export type BookingDraft = { details: BookingDetails; step: 1 | 2 }

export function readBookingDraft(category: EventCategory): BookingDraft | null {
  try {
    const draft = JSON.parse(
      sessionStorage.getItem(KEY) ?? 'null',
    ) as BookingDraft | null
    if (draft?.details?.event_category !== category) return null
    return {
      details: { ...emptyBookingDetails(category), ...draft.details },
      step: draft.step === 2 ? 2 : 1,
    }
  } catch {
    return null
  }
}

export function saveBookingDraft(draft: BookingDraft) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft))
  } catch {
    // Private browsing or full storage: the form still works, it just is not remembered.
  }
}

export function clearBookingDraft() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Nothing was stored.
  }
}
