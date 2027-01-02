/** The colours of the tiles in the logo (src/styles/site.css). */
export type TileColor = 'red' | 'teal' | 'blue' | 'gold' | 'purple' | 'pink'

export type ServiceSellingPoint = {
  title: string
  description: string
  icon: string
}

export type ServiceHero = {
  headline: string
  subheadline: string
}

export type ServiceIntro = {
  headline: string
  paragraphs: string[]
}

export type ServiceImages = {
  titleCard: string
  slider: string[]
  gallery: string[]
  /** v2 paths under src/assets/images/ (see asset-manifest.json) */
  v2?: ServiceImagesV2
}

export type ServiceImagesV2 = {
  titleCard?: string
  slider?: string[]
  gallery?: string[]
}

export type ServiceCta = {
  headline: string
  label: string
  href: string
}

export type Service = {
  id: string
  slug: string
  legacyPath: string
  name: string
  shortDescription: string
  hero: ServiceHero
  /** Four letters for the page's letter blocks, and the logo colour the page wears. */
  tile: { word: string; color: TileColor }
  intro: ServiceIntro
  sellingPoints: ServiceSellingPoint[]
  images: ServiceImages
  /** Heading and venue wording for the details under the intro. */
  practical: { headline: string; where: string }
  /** Slugs of up to three services linked at the end of the page. */
  related: string[]
  cta: ServiceCta
  eventTypes: string[]
}

export type ServicesPageAudience = {
  id: string
  label: string
  description: string
  icon: string
  relatedServiceSlug: string
}

export type ServicesPageContent = {
  hero: ServiceHero
  audiences: ServicesPageAudience[]
  galleryInvite: {
    title: string
    description: string
    primaryLabel: string
  }
}

export type ServicesData = {
  meta: {
    source: string
    generated: string
    bookingUrl: string
    corporateBookingUrl?: string
  }
  services: Service[]
  /** The same on every service page. */
  practical: { whereAreas: string; facts: TitledText[]; relatedTitle: string }
  servicesPage?: ServicesPageContent
}

export type Testimonial = {
  id: string
  quote: string
  /** CMS review text (same as quote when loaded from CMS). */
  review?: string
  name?: string
  role?: string
  rating?: number
  /** Short outcome headline shown when case-study UI ships */
  outcome?: string
  attribution: string
  context?: 'home' | 'corporate' | 'birthday' | 'festival' | 'service'
  serviceSlug?: string
  theme?:
    | 'engagement'
    | 'participation'
    | 'team-bonding'
    | 'kids-involvement'
    | 'community-interaction'
  eventType?: string
  participantCount?: number
}

export type TestimonialsData = {
  meta: { note?: string }
  sections: {
    home: { title: string }
    service: { title: string }
  }
}

export type GoogleReviewsData = {
  meta: { note?: string }
  rating: string
  count: number
  linkLabel: string
  url: string
}

type TitledText = { title: string; description: string }

export type HomePageContent = {
  meta: { source: string; generated: string; note?: string }
  hero: {
    headlinePrimary: string
    headlineAccent: string
    taglineLines: [string, string]
    subheadline: string
    exploreLabel: string
  }
  /** Words on the rolling blocks. Four words of four letters, see the scene in site.css. */
  scene: {
    title: string
    items: { word: string; serviceSlug: string; text: string }[]
  }
  experiences: { title: string; subtitle: string }
  whyUs: { title: string; subtitle: string; reasons: TitledText[] }
  moments: { title: string; linkLabel: string; captions: string[] }
  howItWorks: { title: string; steps: TitledText[] }
}

export type GalleryItem = {
  id: string
  legacySrc: string
  v2Src: string
  alt: string
  caption?: string
  featured?: boolean
  /** When set, shown on matching service detail gallery section */
  serviceSlug?: string
}

export type GalleryStory = {
  id: string
  title: string
  context: string
  serviceSlug: string
}

export type GalleryMetric = {
  value: string
  label: string
}

export type GalleryPageContent = {
  events: { title: string; text: string }
  hero: { headline: string; subheadline: string }
  allLabel: string
  finalCta: { headline: string }
}

export type GalleryData = {
  meta: { source: string; generated: string; note?: string }
  items: GalleryItem[]
  page: GalleryPageContent
}

export type FaqItem = {
  id: string
  question: string
  answer: string
}

export type FaqContentItem = {
  id: string
  question: string
  /** Missing on the booking question, which is filled in with the contact details. */
  answer?: string
  dynamic?: boolean
  /** Only on these service pages. */
  services?: string[]
  /** Also on the homepage. */
  home?: boolean
}

export type FaqsContentData = {
  meta: { source: string; generated: string; note?: string }
  sections: Record<'home' | 'service', { title: string; subtitle: string }>
  bookingFaq: { question: string; responseTime: string }
  items: FaqContentItem[]
}

export type BookingLinksData = {
  meta: { source: string; generated: string; note?: string }
  urls: { default: string; corporate: string }
  corporateServiceSlug: string
  labels: {
    bookNow: string
    book: string
    bookEvent: string
    bookYourEvent: string
    bookYourEventNow: string
    whatsapp: string
    whatsappUs: string
    exploreExperiences: string
  }
}

export type CompanyInfoData = {
  meta: { source: string; generated: string; note?: string }
  site: {
    name: string
    tagline: string
    description: string
    url: string
    locale: string
  }
  contact: {
    email: string
    phone: string
    phoneDisplay: string
    whatsappUrl: string
    location: string
    address: {
      streetAddress: string
      addressLocality: string
      addressRegion: string
      postalCode: string
      addressCountry: string
    }
  }
  footer: {
    columnHeadings: {
      quickLinks: string
      services: string
      contact: string
      planYourEvent: string
    }
    taglineSuffix: string
  }
}

export type SocialLinkItem = {
  id: 'instagram' | 'linkedin'
  url: string
  label: string
  /** @deprecated Use `lines` — kept for backward compatibility */
  tagline?: string
  lines?: string[]
}

export type SocialLinksData = {
  meta: { source: string; generated: string; note?: string }
  items: SocialLinkItem[]
}

export type TrustLogoCategoryId =
  | 'corporate'
  | 'school'
  | 'community'
  | 'partner'
  | 'client'

export type TrustLogoCategory = {
  label: string
  section: { title: string; subtitle: string }
}

export type TrustLogoPlacement = {
  enabled: boolean
  categories: TrustLogoCategoryId[]
}

export type TrustLogoItem = {
  id: string
  name: string
  category: TrustLogoCategoryId
  imagePath: string
  url?: string
  /** Optional city for local credibility */
  city?: string
}

/** @deprecated Use TrustLogoItem */
export type ClientLogoItem = TrustLogoItem

export type TrustLogosData = {
  meta: {
    source: string
    generated: string
    status?: string
    note?: string
  }
  categories: Record<TrustLogoCategoryId, TrustLogoCategory>
  placements: {
    home: TrustLogoPlacement
    about: TrustLogoPlacement
    services: TrustLogoPlacement
    gallery: TrustLogoPlacement
    corporateService: TrustLogoPlacement
  }
  items: TrustLogoItem[]
}

/** @deprecated Use TrustLogosData */
export type ClientLogosData = TrustLogosData

export type EventStoryStatus = 'draft' | 'published' | 'archived'

export type EventStoryAudience =
  | 'corporate'
  | 'school'
  | 'community'
  | 'birthday'
  | 'wedding'
  | 'festival'
  | 'social'

export type EventStoryItem = {
  id: string
  status: EventStoryStatus
  title: string
  location: {
    city: string
    venue?: string
    state?: string
  }
  audience: EventStoryAudience
  participants?: number
  serviceSlug: string
  date?: string
  story: string
  outcomes: string[]
  photoIds: string[]
  featured?: boolean
}

export type EventStoriesData = {
  meta: {
    source: string
    generated: string
    status?: string
    note?: string
  }
  section: { title: string; subtitle: string }
  items: EventStoryItem[]
}

export type GalleryStoriesData = {
  meta: { source: string; generated: string; note?: string }
  title: string
  items: GalleryStory[]
}

export type NavLink = {
  label: string
  to: string
}

export type FooterLinkGroup = {
  title: string
  links: NavLink[]
}

export type NavigationData = {
  meta: { source: string; generated: string }
  main: NavLink[]
  footer: {
    tagline: string
    quickLinks: NavLink[]
    serviceLinks: NavLink[]
    cta: { headline: string; description: string }
  }
}

export type AssetManifestEntry = {
  legacyPath: string
  v2Path: string
  status: 'keep' | 'optimize' | 'remove' | 'missing'
  category: 'branding' | 'services' | 'gallery' | 'marketing'
  serviceSlug?: string
  note?: string
}

export type AssetManifest = {
  meta: { generated: string; note: string }
  entries: AssetManifestEntry[]
}

export type AboutMetric = {
  value: string
  label: string
}

export type SiteMetricId =
  | 'events-hosted'
  | 'participants'
  | 'games-conducted'
  | 'cities-served'

export type SiteMetric = {
  id: SiteMetricId
  value: string
  label: string
}

export type SiteStatsData = {
  meta: { source: string; generated: string; note?: string }
  metrics: SiteMetric[]
}

export type AboutDifferentiator = {
  id: string
  title: string
  tagline: string
  description: string
  icon: string
}

export type AboutAudience = {
  id: string
  label: string
  description: string
  icon: string
  serviceSlug: string
}

export type AboutPageContent = {
  meta: { source: string; generated: string }
  hero: { headline: string; subheadline: string }
  story: {
    title: string
    lead: string
    paragraphs: string[]
    milestones: { era: string; summary: string }[]
  }
  believeInPlay: {
    title: string
    linkLabel: string
    coach: { text: string; linkLabel: string }
    pillars: TitledText[]
  }
  gallery: { title: string; linkLabel: string }
  finalCta: { headline: string }
}
