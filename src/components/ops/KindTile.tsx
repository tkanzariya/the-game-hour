import { cn } from '@/utils/cn'

/** Social or corporate, shown as a letter block. */
export function KindTile({ category }: { category?: string }) {
  const corporate = category === 'corporate'
  const label = corporate ? 'Corporate' : 'Social'
  return (
    <span className={cn('ops-kind', corporate && 'is-corporate')} title={label}>
      <span aria-hidden>{corporate ? 'C' : 'S'}</span>
      <span className="sr-only">{label}</span>
    </span>
  )
}
