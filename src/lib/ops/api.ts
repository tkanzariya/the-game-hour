import type {
  EventCategoryFilter,
  EventStatusFilter,
  OpsEventDetail,
  OpsEventPatch,
  OpsEventSummary,
  OpsGame,
  OpsGameFieldErrors,
  InventoryFieldErrors,
  InventoryItem,
  InventoryItemDetail,
  InventoryItemInput,
  InventoryAdjustmentInput,
  InventoryPurchaseInput,
  InventoryTotals,
  OpsGameInput,
  InvoiceBrief,
  InvoiceChannel,
  InvoiceData,
  InvoiceFieldErrors,
  InvoiceMailErrors,
  InvoiceMailSettings,
  InvoiceInput,
  InvoiceProfile,
  InvoiceProfileErrors,
  InvoiceRecord,
  InvoiceSend,
  OpsInquiry,
  OpsProblem,
  OpsInquiryFieldErrors,
  OpsInquiryInput,
  PublicInquiry,
  OpsSummary,
  OpsSummaryPeriod,
  OpsTeamMember,
  OpsUser,
  TeamMemberErrors,
  TeamMemberInput,
} from './types'

const AUTH_ME = '/cms/api/auth/me.php'
const AUTH_LOGIN = '/cms/api/auth/login.php'
const AUTH_LOGOUT = '/cms/api/auth/logout.php'
const EVENTS_URL = '/cms/api/ops/events.php'
const GAMES_URL = '/cms/api/ops/games.php'
const INQUIRIES_URL = '/cms/api/ops/inquiries.php'
const PUBLIC_INQUIRY_VIEW = '/cms/api/inquiry/view.php'
const PUBLIC_INQUIRY_SUBMIT = '/cms/api/inquiry/submit.php'
const INVENTORY_URL = '/cms/api/ops/inventory.php'
const TEAM_URL = '/cms/api/ops/team.php'
const SUMMARY_URL = '/cms/api/ops/summary.php'
const PROBLEMS_URL = '/cms/api/ops/problems.php'

type JsonMap = Record<string, unknown>

async function readJson(res: Response): Promise<JsonMap> {
  try {
    return (await res.json()) as JsonMap
  } catch {
    return {}
  }
}

function notifySessionExpired(res: Response): void {
  if (res.status === 401 || res.status === 419) {
    window.dispatchEvent(new Event('ops:session-expired'))
  }
}

export async function opsFetch(input: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(input, { credentials: 'include', ...init })
  notifySessionExpired(res)
  return res
}

export type SessionPayload = {
  ok: boolean
  user: OpsUser | null
  csrf: string
  error?: string
}

export async function fetchSession(): Promise<SessionPayload> {
  const res = await fetch(AUTH_ME, { credentials: 'include' })
  const data = await readJson(res)
  return {
    ok: Boolean(data.ok),
    user: (data.user as OpsUser | null) ?? null,
    csrf: String(data.csrf ?? ''),
    error: typeof data.error === 'string' ? data.error : undefined,
  }
}

export async function loginOps(
  username: string,
  password: string,
): Promise<SessionPayload> {
  let res: Response
  try {
    res = await fetch(AUTH_LOGIN, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })
  } catch {
    return {
      ok: false,
      user: null,
      csrf: '',
      error: 'The PHP CMS is not running on port 8765. Keep Vite open and run npm run cms:dev in another terminal (PHP must be installed and on PATH).',
    }
  }
  const raw = await res.text()
  let data: JsonMap = {}
  try {
    data = JSON.parse(raw) as JsonMap
  } catch {
    data = {}
  }
  const fallbackError =
    res.status === 502 || res.status === 503
      ? 'The PHP CMS is not running on port 8765. Keep Vite open and run npm run cms:dev in another terminal (PHP must be installed and on PATH).'
      : 'Could not sign in. Is the PHP CMS running?'
  return {
    ok: Boolean(data.ok) && data.user != null,
    user: (data.user as OpsUser | null) ?? null,
    csrf: String(data.csrf ?? ''),
    error: typeof data.error === 'string' ? data.error : fallbackError,
  }
}

export async function logoutOps(): Promise<void> {
  await fetch(AUTH_LOGOUT, { method: 'POST', credentials: 'include' })
}

export async function fetchEvents(filters: {
  category: EventCategoryFilter
  status: EventStatusFilter
  q: string
  from?: string
  to?: string
}): Promise<{ ok: true; events: OpsEventSummary[] } | { ok: false; error: string }> {
  const params = new URLSearchParams()
  if (filters.category !== 'all') params.set('category', filters.category)
  if (filters.status !== 'all') params.set('status', filters.status)
  if (filters.q.trim()) params.set('q', filters.q.trim())
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)
  const query = params.toString()
  const res = await opsFetch(`${EVENTS_URL}${query ? `?${query}` : ''}`)
  const raw = await res.text()
  let data: JsonMap = {}
  try {
    data = JSON.parse(raw) as JsonMap
  } catch {
    data = {}
  }
  if (!res.ok || !data.ok) {
    return {
      ok: false,
      error: String(data.error ?? 'Could not load events.'),
    }
  }
  return { ok: true, events: (data.events as OpsEventSummary[]) ?? [] }
}

export async function fetchEvent(
  id: string,
): Promise<{ ok: true; event: OpsEventDetail } | { ok: false; error: string }> {
  const res = await opsFetch(`${EVENTS_URL}?id=${encodeURIComponent(id)}`)
  const data = await readJson(res)
  if (!res.ok || !data.ok || !data.event) {
    return { ok: false, error: String(data.error ?? 'Event not found.') }
  }
  return { ok: true, event: data.event as OpsEventDetail }
}

export async function updateEvent(
  id: string,
  patch: OpsEventPatch,
  csrf: string,
): Promise<{ ok: true; event: OpsEventDetail } | { ok: false; error: string }> {
  const res = await opsFetch(`${EVENTS_URL}?id=${encodeURIComponent(id)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrf,
    },
    body: JSON.stringify(patch),
  })
  const data = await readJson(res)
  if (!res.ok || !data.ok || !data.event) {
    return { ok: false, error: String(data.error ?? 'Could not save event.') }
  }
  return { ok: true, event: data.event as OpsEventDetail }
}

export async function deleteEvent(
  id: string,
  csrf: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await opsFetch(`${EVENTS_URL}?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      'X-CSRF-Token': csrf,
    },
  })
  const data = await readJson(res)
  if (!res.ok || !data.ok) {
    return { ok: false, error: String(data.error ?? 'Could not delete event.') }
  }
  return { ok: true }
}

export async function syncEventToCalendar(
  id: string,
  csrf: string,
): Promise<{ ok: true; event: OpsEventDetail; action: string } | { ok: false; error: string }> {
  try {
    const res = await opsFetch(`${EVENTS_URL}?id=${encodeURIComponent(id)}&action=calendar`, {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrf },
    })
    const data = await readJson(res)
    if (!res.ok || !data.ok || !data.event) {
      return { ok: false, error: String(data.error ?? 'Could not update Google Calendar.') }
    }
    return {
      ok: true,
      event: data.event as OpsEventDetail,
      action: String(data.action ?? ''),
    }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export async function fetchGames(): Promise<OpsGame[]> {
  const res = await opsFetch(GAMES_URL)
  const data = await readJson(res)
  if (!res.ok || !data.ok) return []
  return (data.games as OpsGame[]) ?? []
}

export async function loadGames(): Promise<
  { ok: true; games: OpsGame[] } | { ok: false; error: string }
> {
  try {
    const res = await opsFetch(GAMES_URL)
    const data = await readJson(res)
    if (!res.ok || !data.ok) {
      return { ok: false, error: String(data.error ?? 'Could not load games.') }
    }
    return { ok: true, games: (data.games as OpsGame[]) ?? [] }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export type GameSaveResult =
  | { ok: true; game: OpsGame }
  | { ok: false; error: string; fieldErrors?: OpsGameFieldErrors }

export async function saveGame(
  id: number | null,
  input: OpsGameInput,
  csrf: string,
): Promise<GameSaveResult> {
  const res = await opsFetch(id === null ? GAMES_URL : `${GAMES_URL}?id=${id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
    body: JSON.stringify({
      ...input,
      avg_duration_minutes: input.avg_duration_minutes.trim(),
    }),
  })
  const data = await readJson(res)
  if (!res.ok || !data.ok || !data.game) {
    return {
      ok: false,
      error: String(data.error ?? 'Could not save game.'),
      fieldErrors: (data.errors as OpsGameFieldErrors | undefined) ?? undefined,
    }
  }
  return { ok: true, game: data.game as OpsGame }
}

export async function deleteGame(
  id: number,
  csrf: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await opsFetch(`${GAMES_URL}?id=${id}`, {
    method: 'DELETE',
    headers: { 'X-CSRF-Token': csrf },
  })
  const data = await readJson(res)
  if (!res.ok || !data.ok) {
    return { ok: false, error: String(data.error ?? 'Could not delete game.') }
  }
  return { ok: true }
}

export async function fetchTeam(): Promise<OpsTeamMember[]> {
  const res = await opsFetch(TEAM_URL)
  const data = await readJson(res)
  if (!res.ok || !data.ok) return []
  return (data.team as OpsTeamMember[]) ?? []
}

async function teamChange(
  url: string,
  init: RequestInit,
): Promise<{ ok: true; team: OpsTeamMember[] } | { ok: false; error: string }> {
  try {
    const res = await opsFetch(url, init)
    const data = await readJson(res)
    if (!res.ok || !data.ok) {
      return { ok: false, error: String(data.error ?? 'Could not save that.') }
    }
    return { ok: true, team: (data.team as OpsTeamMember[]) ?? [] }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export function setTeamMemberStatus(
  id: number,
  status: 'active' | 'inactive',
  csrf: string,
) {
  return teamChange(`${TEAM_URL}?action=status&id=${id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
    body: JSON.stringify({ status }),
  })
}

export async function saveTeamMember(
  id: number | null,
  input: TeamMemberInput,
  resume: File | null,
  csrf: string,
): Promise<
  | { ok: true; id: number; team: OpsTeamMember[] }
  | { ok: false; error: string; fieldErrors?: TeamMemberErrors }
> {
  try {
    const form = new FormData()
    form.set('payload', JSON.stringify(input))
    if (resume) form.set('resume', resume)
    const res = await opsFetch(`${TEAM_URL}?action=save${id ? `&id=${id}` : ''}`, {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrf },
      body: form,
    })
    const data = await readJson(res)
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        error: String(data.error ?? 'Could not save the coach.'),
        fieldErrors: data.errors as TeamMemberErrors | undefined,
      }
    }
    return { ok: true, id: Number(data.id), team: (data.team as OpsTeamMember[]) ?? [] }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export function deleteTeamMember(id: number, csrf: string) {
  return teamChange(`${TEAM_URL}?id=${id}`, {
    method: 'DELETE',
    headers: { 'X-CSRF-Token': csrf },
  })
}

/** Resumes are private: this address only works while signed in. */
export function teamResumeUrl(id: number): string {
  return `${TEAM_URL}?id=${id}&resume=1`
}

export async function fetchSummary(
  period: OpsSummaryPeriod,
): Promise<{ ok: true; summary: OpsSummary } | { ok: false; error: string }> {
  const res = await opsFetch(`${SUMMARY_URL}?period=${encodeURIComponent(period)}`)
  const data = await readJson(res)
  if (!res.ok || !data.ok || !data.summary) {
    return { ok: false, error: String(data.error ?? 'Could not load dashboard.') }
  }
  return { ok: true, summary: data.summary as OpsSummary }
}

/* ---------------------------------------------------------------- inquiries */

export async function loadInquiries(): Promise<
  { ok: true; inquiries: OpsInquiry[] } | { ok: false; error: string }
> {
  try {
    const res = await opsFetch(INQUIRIES_URL)
    const data = await readJson(res)
    if (!res.ok || !data.ok) {
      return { ok: false, error: String(data.error ?? 'Could not load inquiries.') }
    }
    return { ok: true, inquiries: (data.inquiries as OpsInquiry[]) ?? [] }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export async function loadInquiry(
  id: string,
): Promise<{ ok: true; inquiry: OpsInquiry } | { ok: false; error: string; notFound?: boolean }> {
  try {
    const res = await opsFetch(`${INQUIRIES_URL}?id=${encodeURIComponent(id)}`)
    const data = await readJson(res)
    if (!res.ok || !data.ok || !data.inquiry) {
      return {
        ok: false,
        error: String(data.error ?? 'Could not load this inquiry.'),
        notFound: res.status === 404,
      }
    }
    return { ok: true, inquiry: data.inquiry as OpsInquiry }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export type InquirySaveResult =
  | { ok: true; inquiry: OpsInquiry }
  | { ok: false; error: string; fieldErrors?: OpsInquiryFieldErrors }

export async function saveInquiry(
  id: number | null,
  input: OpsInquiryInput,
  csrf: string,
): Promise<InquirySaveResult> {
  try {
    const res = await opsFetch(id === null ? INQUIRIES_URL : `${INQUIRIES_URL}?id=${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: JSON.stringify(input),
    })
    const data = await readJson(res)
    if (!res.ok || !data.ok || !data.inquiry) {
      return {
        ok: false,
        error: String(data.error ?? 'Could not save the inquiry.'),
        fieldErrors: (data.errors as OpsInquiryFieldErrors | undefined) ?? undefined,
      }
    }
    return { ok: true, inquiry: data.inquiry as OpsInquiry }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export async function inquiryAction(
  id: number,
  action: 'expire' | 'extend' | 'reopen',
  csrf: string,
  minutes?: number,
): Promise<{ ok: true; inquiry: OpsInquiry } | { ok: false; error: string }> {
  try {
    const res = await opsFetch(`${INQUIRIES_URL}?id=${id}&action=${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: JSON.stringify({ minutes }),
    })
    const data = await readJson(res)
    if (!res.ok || !data.ok || !data.inquiry) {
      return { ok: false, error: String(data.error ?? 'Could not update the inquiry.') }
    }
    return { ok: true, inquiry: data.inquiry as OpsInquiry }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export async function deleteInquiry(
  id: number,
  csrf: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await opsFetch(`${INQUIRIES_URL}?id=${id}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrf },
    })
    const data = await readJson(res)
    if (!res.ok || !data.ok) {
      return { ok: false, error: String(data.error ?? 'Could not delete the inquiry.') }
    }
    return { ok: true }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

/* ----------------------------------------------- customer (public, no login) */

export type PublicInquiryResult =
  | { ok: true; inquiry: PublicInquiry }
  | { ok: false; error: string; code?: string }

async function publicInquiryRequest(
  url: string,
  init?: RequestInit,
): Promise<PublicInquiryResult> {
  try {
    const res = await fetch(url, init)
    const data = await readJson(res)
    if (!res.ok || !data.ok || !data.inquiry) {
      return {
        ok: false,
        error: String(data.error ?? 'Something went wrong. Please try again.'),
        code: typeof data.code === 'string' ? data.code : undefined,
      }
    }
    return { ok: true, inquiry: data.inquiry as PublicInquiry }
  } catch {
    return {
      ok: false,
      error: 'We could not reach the server. Check your connection and try again.',
      code: 'network',
    }
  }
}

export function fetchPublicInquiry(token: string): Promise<PublicInquiryResult> {
  return publicInquiryRequest(`${PUBLIC_INQUIRY_VIEW}?token=${encodeURIComponent(token)}`)
}

export function submitPublicInquiry(
  token: string,
  gameIds: number[],
): Promise<PublicInquiryResult> {
  return publicInquiryRequest(PUBLIC_INQUIRY_SUBMIT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, game_ids: gameIds }),
  })
}

/* ---------------------------------------------------------------- inventory */

export type InventoryResult =
  | { ok: true; item: InventoryItemDetail }
  | { ok: false; error: string; fieldErrors?: InventoryFieldErrors }

const NETWORK_ERROR = 'Could not reach the server. Check your connection.'

async function inventoryItemRequest(url: string, init: RequestInit): Promise<InventoryResult> {
  try {
    const res = await opsFetch(url, init)
    const data = await readJson(res)
    if (!res.ok || !data.ok || !data.item) {
      return {
        ok: false,
        error: String(data.error ?? 'Could not save that.'),
        fieldErrors: (data.errors as InventoryFieldErrors | undefined) ?? undefined,
      }
    }
    return { ok: true, item: data.item as InventoryItemDetail }
  } catch {
    return { ok: false, error: NETWORK_ERROR }
  }
}

export async function loadInventory(): Promise<
  { ok: true; items: InventoryItem[]; totals: InventoryTotals } | { ok: false; error: string }
> {
  try {
    const res = await opsFetch(INVENTORY_URL)
    const data = await readJson(res)
    if (!res.ok || !data.ok) {
      return { ok: false, error: String(data.error ?? 'Could not load inventory.') }
    }
    return {
      ok: true,
      items: (data.items as InventoryItem[]) ?? [],
      totals: data.totals as InventoryTotals,
    }
  } catch {
    return { ok: false, error: NETWORK_ERROR }
  }
}

export async function loadInventoryItem(
  id: number,
): Promise<{ ok: true; item: InventoryItemDetail } | { ok: false; error: string; notFound?: boolean }> {
  try {
    const res = await opsFetch(`${INVENTORY_URL}?id=${id}`)
    const data = await readJson(res)
    if (!res.ok || !data.ok || !data.item) {
      return {
        ok: false,
        error: String(data.error ?? 'Could not load this item.'),
        notFound: res.status === 404,
      }
    }
    return { ok: true, item: data.item as InventoryItemDetail }
  } catch {
    return { ok: false, error: NETWORK_ERROR }
  }
}

export function saveInventoryItem(
  id: number | null,
  input: InventoryItemInput,
  csrf: string,
): Promise<InventoryResult> {
  return inventoryItemRequest(id === null ? INVENTORY_URL : `${INVENTORY_URL}?id=${id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
    body: JSON.stringify(input),
  })
}

export async function deleteInventoryItem(
  id: number,
  csrf: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await opsFetch(`${INVENTORY_URL}?resource=item&id=${id}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrf },
    })
    const data = await readJson(res)
    if (!res.ok || !data.ok) {
      return { ok: false, error: String(data.error ?? 'Could not delete the item.') }
    }
    return { ok: true }
  } catch {
    return { ok: false, error: NETWORK_ERROR }
  }
}

/** Create (purchaseId null) or edit a purchase. Sent as a form so an invoice file can ride along. */
export function saveInventoryPurchase(
  itemId: number,
  purchaseId: number | null,
  input: InventoryPurchaseInput,
  csrf: string,
): Promise<InventoryResult> {
  const form = new FormData()
  form.append('item_id', String(itemId))
  form.append('purchased_on', input.purchased_on)
  form.append('quantity', input.quantity.trim())
  form.append('price_mode', input.price_mode)
  form.append('price', input.price.trim())
  form.append('vendor', input.vendor)
  form.append('notes', input.notes)
  if (input.invoice) form.append('invoice', input.invoice)
  else if (input.remove_invoice) form.append('remove_invoice', '1')
  const query = purchaseId === null ? '?resource=purchase' : `?resource=purchase&id=${purchaseId}`
  return inventoryItemRequest(`${INVENTORY_URL}${query}`, {
    method: 'POST',
    headers: { 'X-CSRF-Token': csrf },
    body: form,
  })
}

export function deleteInventoryPurchase(id: number, csrf: string): Promise<InventoryResult> {
  return inventoryItemRequest(`${INVENTORY_URL}?resource=purchase&id=${id}`, {
    method: 'DELETE',
    headers: { 'X-CSRF-Token': csrf },
  })
}

export function saveInventoryAdjustment(
  itemId: number,
  input: InventoryAdjustmentInput,
  csrf: string,
): Promise<InventoryResult> {
  return inventoryItemRequest(`${INVENTORY_URL}?resource=adjustment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
    body: JSON.stringify({ ...input, item_id: itemId }),
  })
}

export function deleteInventoryAdjustment(id: number, csrf: string): Promise<InventoryResult> {
  return inventoryItemRequest(`${INVENTORY_URL}?resource=adjustment&id=${id}`, {
    method: 'DELETE',
    headers: { 'X-CSRF-Token': csrf },
  })
}

export function inventoryInvoiceUrl(purchaseId: number, download = false): string {
  return `${INVENTORY_URL}?resource=invoice&id=${purchaseId}${download ? '&download=1' : ''}`
}

/* ----------------------------------------------------------------- invoices */

const INVOICES_URL = '/cms/api/ops/invoices.php'

export async function loadInvoiceData(
  eventId: number | string,
): Promise<({ ok: true } & InvoiceData) | { ok: false; error: string; notFound?: boolean }> {
  try {
    const res = await opsFetch(`${INVOICES_URL}?event_id=${encodeURIComponent(String(eventId))}`)
    const data = await readJson(res)
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        error: String(data.error ?? 'Could not load the invoice.'),
        notFound: res.status === 404,
      }
    }
    return { ok: true, ...(data as unknown as InvoiceData) }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export type InvoiceSaveResult =
  | {
      ok: true
      invoice: InvoiceRecord
      sends: InvoiceSend[]
      /** null when the event price was not asked to change. */
      eventPriceUpdated: boolean | null
    }
  | { ok: false; error: string; fieldErrors?: InvoiceFieldErrors }

export async function saveInvoice(
  eventId: number | string,
  input: InvoiceInput,
  csrf: string,
): Promise<InvoiceSaveResult> {
  try {
    const res = await opsFetch(`${INVOICES_URL}?event_id=${encodeURIComponent(String(eventId))}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: JSON.stringify(input),
    })
    const data = await readJson(res)
    if (!res.ok || !data.ok || !data.invoice) {
      return {
        ok: false,
        error: String(data.error ?? 'Could not save the invoice.'),
        fieldErrors: (data.errors as InvoiceFieldErrors | undefined) ?? undefined,
      }
    }
    return {
      ok: true,
      invoice: data.invoice as InvoiceRecord,
      sends: (data.sends as InvoiceSend[]) ?? [],
      eventPriceUpdated:
        typeof data.event_price_updated === 'boolean' ? data.event_price_updated : null,
    }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export type InvoiceEmailInput = {
  to: string
  subject: string
  message: string
  paymentState: import('./invoice').PaymentState
  due: number
}

export async function sendInvoiceEmail(
  eventId: number | string,
  email: InvoiceEmailInput,
  pdf: Blob,
  filename: string,
  csrf: string,
): Promise<
  | { ok: true; sends: InvoiceSend[] }
  | {
      ok: false
      error: string
      fieldErrors?: Partial<Record<'to' | 'subject' | 'message' | 'pdf', string>>
    }
> {
  try {
    const form = new FormData()
    form.set('to', email.to)
    form.set('subject', email.subject)
    form.set('message', email.message)
    form.set('payment_state', email.paymentState)
    form.set('due', String(email.due))
    form.set('pdf', pdf, filename)
    const res = await opsFetch(
      `${INVOICES_URL}?event_id=${encodeURIComponent(String(eventId))}&action=send`,
      { method: 'POST', headers: { 'X-CSRF-Token': csrf }, body: form },
    )
    const data = await readJson(res)
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        error: String(data.error ?? 'The email could not be sent.'),
        fieldErrors: data.errors as Record<string, string> | undefined,
      }
    }
    return { ok: true, sends: (data.sends as InvoiceSend[]) ?? [] }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export async function loadInvoiceProfile(): Promise<
  { ok: true; profile: InvoiceProfile; hasSignature: boolean } | { ok: false; error: string }
> {
  try {
    const res = await opsFetch(`${INVOICES_URL}?resource=profile`)
    const data = await readJson(res)
    if (!res.ok || !data.ok || !data.profile) {
      return { ok: false, error: String(data.error ?? 'Could not load the invoice settings.') }
    }
    return {
      ok: true,
      profile: data.profile as InvoiceProfile,
      hasSignature: Boolean(data.has_signature),
    }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export async function saveInvoiceProfile(
  profile: InvoiceProfile,
  csrf: string,
): Promise<
  | { ok: true; profile: InvoiceProfile; hasSignature: boolean }
  | { ok: false; error: string; fieldErrors?: InvoiceProfileErrors }
> {
  try {
    const res = await opsFetch(`${INVOICES_URL}?resource=profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: JSON.stringify(profile),
    })
    const data = await readJson(res)
    if (!res.ok || !data.ok || !data.profile) {
      return {
        ok: false,
        error: String(data.error ?? 'Could not save the settings.'),
        fieldErrors: (data.errors as InvoiceProfileErrors | undefined) ?? undefined,
      }
    }
    return {
      ok: true,
      profile: data.profile as InvoiceProfile,
      hasSignature: Boolean(data.has_signature),
    }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export async function uploadInvoiceSignature(
  file: File,
  csrf: string,
): Promise<{ ok: true; hasSignature: boolean } | { ok: false; error: string }> {
  try {
    const form = new FormData()
    form.set('signature', file)
    const res = await opsFetch(`${INVOICES_URL}?resource=signature`, {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrf },
      body: form,
    })
    const data = await readJson(res)
    if (!res.ok || !data.ok) {
      return { ok: false, error: String(data.error ?? 'Could not upload the signature.') }
    }
    return { ok: true, hasSignature: Boolean(data.has_signature) }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export async function removeInvoiceSignature(
  csrf: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await opsFetch(`${INVOICES_URL}?resource=signature`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrf },
    })
    const data = await readJson(res)
    if (!res.ok || !data.ok) {
      return { ok: false, error: String(data.error ?? 'Could not remove the signature.') }
    }
    return { ok: true }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

/** The signature as a data URL (for the PDF and its preview), or null when none is uploaded. */
export async function fetchInvoiceSignature(): Promise<string | null> {
  try {
    const res = await opsFetch(`${INVOICES_URL}?resource=signature`)
    if (!res.ok) return null
    const blob = await res.blob()
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null)
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

/** The invoice number and last send of an event, for the badge on the event page. */
export async function loadInvoiceBrief(
  eventId: number | string,
): Promise<{ ok: true; brief: InvoiceBrief | null } | { ok: false; error: string }> {
  try {
    const res = await opsFetch(
      `${INVOICES_URL}?event_id=${encodeURIComponent(String(eventId))}&brief=1`,
    )
    const data = await readJson(res)
    if (!res.ok || !data.ok) {
      return { ok: false, error: String(data.error ?? 'Could not load the invoice.') }
    }
    return { ok: true, brief: (data.invoice as InvoiceBrief | null) ?? null }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

/** Record an invoice that was opened in WhatsApp or an email app, so the invoice shows how it went out. */
export async function logInvoiceSend(
  eventId: number | string,
  entry: {
    channel: Exclude<InvoiceChannel, 'email'>
    to: string
    subject: string
    paymentState: import('./invoice').PaymentState
    due: number
  },
  csrf: string,
): Promise<{ ok: true; sends: InvoiceSend[] } | { ok: false; error: string }> {
  try {
    const res = await opsFetch(
      `${INVOICES_URL}?event_id=${encodeURIComponent(String(eventId))}&action=log`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify({
          channel: entry.channel,
          to: entry.to,
          subject: entry.subject,
          payment_state: entry.paymentState,
          due: entry.due,
        }),
      },
    )
    const data = await readJson(res)
    if (!res.ok || !data.ok) {
      return { ok: false, error: String(data.error ?? 'Could not record that.') }
    }
    return { ok: true, sends: (data.sends as InvoiceSend[]) ?? [] }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export async function loadMailSettings(): Promise<
  { ok: true; mail: InvoiceMailSettings } | { ok: false; error: string }
> {
  try {
    const res = await opsFetch(`${INVOICES_URL}?resource=mail`)
    const data = await readJson(res)
    if (!res.ok || !data.ok || !data.mail) {
      return { ok: false, error: String(data.error ?? 'Could not load the email settings.') }
    }
    return { ok: true, mail: data.mail as InvoiceMailSettings }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export async function saveMailSettings(
  input: { from_email: string; resend_api_key?: string; remove_key?: boolean },
  csrf: string,
): Promise<
  | { ok: true; mail: InvoiceMailSettings }
  | { ok: false; error: string; fieldErrors?: InvoiceMailErrors }
> {
  try {
    const res = await opsFetch(`${INVOICES_URL}?resource=mail`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: JSON.stringify(input),
    })
    const data = await readJson(res)
    if (!res.ok || !data.ok || !data.mail) {
      return {
        ok: false,
        error: String(data.error ?? 'Could not save the email settings.'),
        fieldErrors: (data.errors as InvoiceMailErrors | undefined) ?? undefined,
      }
    }
    return { ok: true, mail: data.mail as InvoiceMailSettings }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

/** Sends a short test message and returns exactly what the mail service answered. */
export async function sendTestEmail(
  to: string,
  csrf: string,
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  try {
    const res = await opsFetch(`${INVOICES_URL}?resource=mail&action=test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: JSON.stringify({ to }),
    })
    const data = await readJson(res)
    if (!res.ok || !data.ok) {
      return { ok: false, error: String(data.error ?? 'The test email could not be sent.') }
    }
    return { ok: true, message: String(data.message ?? 'Test email sent.') }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}

export async function fetchProblems(): Promise<
  { ok: true; problems: OpsProblem[] } | { ok: false; error: string }
> {
  try {
    const res = await opsFetch(PROBLEMS_URL)
    const data = await readJson(res)
    if (!res.ok || !data.ok) {
      return { ok: false, error: String(data.error ?? 'Could not load the problem log.') }
    }
    return { ok: true, problems: (data.problems as OpsProblem[]) ?? [] }
  } catch {
    return { ok: false, error: 'Could not reach the server. Check your connection.' }
  }
}
