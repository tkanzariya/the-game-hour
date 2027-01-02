import type { Shot } from '@/components/site'
import {
  GALLERY_EVENT_MOMENT_CMS_KEYS,
  GALLERY_FEATURED_CMS_KEYS,
} from '@/data/image-keys'
import { getPhoto } from '@/lib/photos'
import { getServiceBySlug } from '@/lib/services'

/** Drops repeats: two dashboard slots can hold the same picture. */
function unique(shots: Shot[], without?: string): Shot[] {
  const seen = new Set(without ? [getPhoto(without).id] : [])
  return shots.filter(({ slot }) => {
    const { id } = getPhoto(slot)
    return !seen.has(id) && Boolean(seen.add(id))
  })
}

/** Photos of one service. On its own page the top photo is left out, since it is already shown there. */
export function getServiceShots(slug: string, withTopPhoto = false): Shot[] {
  const name = getServiceBySlug(slug)?.name ?? 'Event'
  const slots = [
    'slider-1',
    'slider-2',
    'gallery-1',
    'gallery-2',
    'slider-3',
    'gallery-3',
    'gallery-4',
  ]
  return unique(
    slots.map((slot, index) => ({
      slot: `${slug}-${slot}`,
      alt: `${name} by The Game Hour, photo ${index + 1}`,
    })),
    withTopPhoto ? undefined : `${slug}-slider-1`,
  )
}

/** The mixed set on the gallery page. */
export function getAllShots(): Shot[] {
  return unique(
    [...GALLERY_FEATURED_CMS_KEYS, ...GALLERY_EVENT_MOMENT_CMS_KEYS].map(
      (slot, index) => ({ slot, alt: `A Game Hour event, photo ${index + 1}` }),
    ),
  )
}
