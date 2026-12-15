export type OpsRole = 'admin' | 'coach'

export type OpsUser = {
  id: number
  name: string
  email: string
  role: OpsRole
}

export type EventCategoryFilter = 'all' | 'social' | 'corporate'
export type EventStatusFilter = 'all' | 'pending' | 'cancelled' | 'completed'
export type EventDateRangeFilter = import('./dateRange').EventDateRangeFilter

export type OpsEventSummary = {
  id: number | string
  display_name: string
  event_category: 'social' | 'corporate'
  event_status: 'pending' | 'cancelled' | 'completed'
  email: string
  contact_name: string
  phone: string
  address: string
  birthday_person_name: string | null
  company_name: string | null
  instagram_handle: string | null
  event_type: string | null
  participant_count: number
  age_group: string | null
  event_date: string
  event_time: string
  venue_name: string | null
  venue_type: 'indoor' | 'outdoor' | null
  payment_mode: string | null
  referral_source: string | null
  special_requirements: string | null
  price: number | null
  advance_amount: number | null
  full_payment_amount: number | null
  event_expenses: number | null
  advance_payment_date: string | null
  full_payment_date: string | null
  advance_payment_completed: boolean
  full_payment_completed: boolean
  added_to_calendar: boolean
  has_screenshot: boolean
  created_at: string | null
}

export type OpsNamedRef = {
  id: number
  name: string
}

export type OpsEventDetail = OpsEventSummary & {
  games: OpsNamedRef[]
  team: OpsNamedRef[]
  screenshot_url: string | null
  /** True once the event exists on the shared Google Calendar. */
  on_google_calendar?: boolean
  /** False when Google Calendar has not been set up on the server. */
  calendar_sync_available?: boolean
  /** Plain-words reason Google Calendar is not running yet, if any. */
  calendar_setup_issue?: string | null
}

export type OpsGame = {
  id: number
  name: string
  description?: string | null
  formation?: string | null
  avg_duration_minutes?: number | null
  group_size?: string | null
  traits?: string[]
  video_url?: string | null
  venue_indoor?: boolean
  venue_outdoor?: boolean
  age_groups?: string[]
  event_types?: string[]
}

export type OpsGameInput = {
  name: string
  formation: string
  event_types: string[]
  age_groups: string[]
  venue_indoor: boolean
  venue_outdoor: boolean
  video_url: string
  avg_duration_minutes: string
  description: string
  group_size: string
  traits: string[]
}

export type OpsGameFieldErrors = Partial<Record<keyof OpsGameInput, string>>

export type InquiryStatus = 'pending' | 'opened' | 'submitted' | 'expired'

export type OpsInquiry = {
  id: number
  token: string
  customer_name: string
  customer_phone: string | null
  event_types: string[]
  age_groups: string[]
  participants: number | null
  max_games: number | null
  status: InquiryStatus
  created_at: string
  expires_at: string
  opened_at: string | null
  submitted_at: string | null
  game_count: number
  selected_count: number
  server_time: string
  /** Only on the single-inquiry response. */
  game_ids?: number[]
  selected_ids?: number[]
  selected_games?: { id: number; name: string }[]
}

export type OpsInquiryInput = {
  customer_name: string
  customer_phone: string
  event_types: string[]
  age_groups: string[]
  participants: string
  max_games: string
  game_ids: number[]
  expiry_minutes: number
}

export type OpsInquiryFieldErrors = Partial<Record<keyof OpsInquiryInput, string>>

export type PublicInquiryGame = {
  id: number
  name: string
  description: string
  formation: string | null
  avg_duration_minutes: number | null
  group_size: string | null
  traits: string[]
  video_url: string | null
  venue_indoor: boolean
  venue_outdoor: boolean
}

export type PublicInquiry = {
  customer_name: string
  event_types?: string[]
  age_groups?: string[]
  participants?: number | null
  max_games?: number | null
  status: InquiryStatus
  expires_at: string
  submitted_at?: string | null
  server_time: string
  games: PublicInquiryGame[]
  selected_ids: number[]
}

export type InventoryItem = {
  id: number
  name: string
  category: string | null
  unit: string
  min_stock: number
  notes: string | null
  stock: number
  total_purchased: number
  total_spent: number
  avg_cost: number
  value: number
  last_purchased_on: string | null
  purchase_count: number
  out_of_stock: boolean
  low_stock: boolean
}

export type InventoryPurchase = {
  id: number
  purchased_on: string
  quantity: number
  unit_price: number
  total: number
  vendor: string | null
  notes: string | null
  has_invoice: boolean
  invoice_name: string | null
}

export type InventoryAdjustment = {
  id: number
  adjusted_on: string
  delta: number
  reason: string
  notes: string | null
}

export type InventoryItemDetail = InventoryItem & {
  purchases: InventoryPurchase[]
  adjustments: InventoryAdjustment[]
}

export type InventoryTotals = {
  item_count: number
  units: number
  value: number
  spent: number
  low: number
  out: number
}

export type InventoryItemInput = {
  name: string
  category: string
  min_stock: string
  notes: string
}

export type InventoryPurchaseInput = {
  purchased_on: string
  quantity: string
  /** Whether `price` is what one cost or the total paid. */
  price_mode: 'each' | 'total'
  price: string
  vendor: string
  notes: string
  invoice: File | null
  remove_invoice: boolean
}

export type InventoryAdjustmentInput = {
  adjusted_on: string
  reason: string
  quantity: string
  notes: string
}

export type InventoryFieldErrors = Record<string, string>

export type OpsTeamMember = {
  id: number
  name: string
  email?: string | null
  phone?: string | null
  position?: string
  address?: string | null
  date_of_birth?: string | null
  employment_status?: string | null
  previous_company?: string | null
  previous_post?: string | null
  qualification?: string | null
  referral?: string | null
  has_resume?: boolean
  has_vehicle?: boolean
  willing_to_travel?: boolean
  /** Only active people are offered when assigning a team to an event. */
  status?: 'active' | 'inactive'
  terms_accepted_at?: string | null
  created_at?: string | null
  /** Every event they are assigned to. */
  event_count?: number
  /** Events that have taken place (not cancelled). */
  attended_count?: number
}

export type TeamMemberInput = {
  name: string
  phone: string
  email: string
  date_of_birth: string
  address: string
  qualification: string
  employment_status: string
  previous_company: string
  previous_post: string
  referral: string
  has_vehicle: 'yes' | 'no'
  willing_to_travel: 'yes' | 'no'
  status: 'active' | 'inactive'
  remove_resume: boolean
}

export type TeamMemberErrors = Partial<Record<keyof TeamMemberInput | 'resume', string>>

export type OpsSummaryPeriod =
  | 'all'
  | 'week'
  | 'month'
  | 'year'
  | 'last_month'
  | 'last_6_months'
  | 'last_year'

export type OpsSummaryEvent = {
  id: number | string
  display_name: string
  event_date: string
  event_time?: string
  venue_name?: string | null
  event_category?: string
  event_status?: string
}

export type OpsSummaryMonth = {
  month: string
  price: number
  advance: number
  final: number
  expenses: number
  social: number
  corporate: number
  events: number
  finished: number
  upcoming: number
  overdue: number
}

export type OpsSummary = {
  period: OpsSummaryPeriod
  from: string
  to: string
  kpis: {
    pending_next_7: number
    pending_in_range: number
    social_in_range: number
    corporate_in_range: number
    booked_price: number
    collected_advance: number
    remaining: number
    expenses: number
  }
  this_month: {
    month: string
    revenue: number
    expenses: number
    profit: number
  }
  overall: {
    events: number
    revenue: number
    expenses: number
    profit: number
  }
  upcoming: OpsSummaryEvent[]
  overdue: OpsSummaryEvent[]
  upcoming_count: number
  overdue_count: number
  by_month: OpsSummaryMonth[]
}

export type OpsEventPatch = {
  event_status?: OpsEventSummary['event_status']
  venue_name?: string | null
  event_date?: string
  event_time?: string
  price?: number | null
  event_expenses?: number | null
  advance_amount?: number | null
  full_payment_amount?: number | null
  advance_payment_date?: string | null
  full_payment_date?: string | null
  advance_payment_completed?: boolean
  full_payment_completed?: boolean
  added_to_calendar?: boolean
  instagram_handle?: string | null
  event_type?: string | null
  age_group?: string | null
  participant_count?: number
  venue_type?: 'indoor' | 'outdoor'
  payment_mode?: string | null
  referral_source?: string | null
  special_requirements?: string | null
  game_ids?: number[]
  team_ids?: number[]
}

/* ----------------------------------------------------------------- invoices */

export type InvoiceProfile = {
  company_name: string
  email: string
  phone: string
  website: string
  gstin: string
  signatory: string
  upi_id: string
  upi_name: string
  bank_name: string
  bank_account_name: string
  bank_account_number: string
  bank_ifsc: string
  terms: string
}

export type InvoiceProfileErrors = Partial<Record<keyof InvoiceProfile, string>>

export type InvoiceRecord = {
  id: number
  event_id: number
  invoice_number: string
  invoice_date: string
  item_name: string
  hours: number | null
  gst_mode: import('./invoice').GstMode
  amount: number
  bill_name: string
  bill_address: string
  bill_phone: string
  bill_email: string
  total: number
}

export type InvoiceInput = {
  invoice_number: string
  invoice_date: string
  item_name: string
  hours: string
  gst_mode: import('./invoice').GstMode
  amount: string
  bill_name: string
  bill_address: string
  bill_phone: string
  bill_email: string
  /** Also set the event price to the invoice total (GST included). */
  sync_event_price: boolean
}

export type InvoiceFieldErrors = Partial<Record<keyof InvoiceInput, string>>

export type InvoiceChannel = 'email' | 'whatsapp' | 'mailto' | 'gmail'

export type InvoiceSend = {
  sent_at: string | null
  channel: InvoiceChannel
  sent_to: string
  subject: string
  payment_state: import('./invoice').PaymentState
  total: number
  due: number
}

export type InvoiceData = {
  invoice: InvoiceRecord | null
  suggested_number: string
  sends: InvoiceSend[]
  mail_ready: boolean
  /** The address invoices are emailed from. */
  mail_from: string
  profile: InvoiceProfile
  has_signature: boolean
}

export type InvoiceMailSettings = {
  from_email: string
  /** Where the Resend key is kept: the server config file, the key saved in Settings, or nowhere yet. */
  key_source: 'config' | 'settings' | null
  /** Last four characters of the key, so it can be recognised without being shown. */
  key_hint: string | null
  ready: boolean
}

export type InvoiceMailErrors = Partial<Record<'from_email' | 'resend_api_key' | 'to', string>>

export type InvoiceBrief = {
  invoice_number: string
  total: number
  last_sent: InvoiceSend | null
}

/** One thing that went wrong for a visitor on a public form (see cms/includes/problem-log.php). */
export type OpsProblem = {
  ref: string
  /** UTC, e.g. 2026-12-16T05:03:00Z */
  at: string
  form: string
  kind:
    | 'validation'
    | 'upload'
    | 'too_large'
    | 'database'
    | 'server'
    | 'payload'
    | 'network'
    | 'timeout'
    | 'response'
  message: string
  agent?: string
  context?: {
    contact?: { name?: string; phone?: string; email?: string }
    category?: string
    event_date?: string
    fields?: Record<string, string>
    http_status?: number
    reply_start?: string
    reported_by?: string
    screenshot?: { name?: string; type?: string; size?: number; error?: number }
    screenshot_kb?: number
    [key: string]: unknown
  }
}
