import type { CSSProperties } from 'react'
import { useLightbox } from '@/components/ImageLightbox'
import { getPhoto } from '@/lib/photos'
import { Photo } from './Photo'

export type Shot = { slot: string; alt: string; caption?: string }

type ShotButtonProps = {
  shots: Shot[]
  index: number
  sizes: string
  style?: CSSProperties
}

/** One photo that opens the full-screen viewer, with the rest of its set a swipe away. */
export function ShotButton({ shots, index, sizes, style }: ShotButtonProps) {
  const { open } = useLightbox()
  const shot = shots[index]
  return (
    <button
      type="button"
      className="g-shot"
      style={style}
      aria-label={`Open photo: ${shot.alt}`}
      onClick={() =>
        open({
          items: shots.map(({ slot, alt, caption }) => ({
            src: getPhoto(slot).src,
            alt,
            caption,
          })),
          index,
        })
      }
    >
      <Photo slot={shot.slot} alt={shot.alt} sizes={sizes} />
    </button>
  )
}

/** Width over height, kept within a range that sits well in a row. */
export function shotRatio(slot: string): number {
  const { width, height } = getPhoto(slot)
  return Math.min(Math.max(width / height, 0.66), 2)
}

/** How wide a row of photos is, counted in photo heights. */
const ROW_RATIO = 4.2

/** Splits the photos into rows of about the same width, so no row ends with one photo on its own. */
function toRows(ratios: number[]): number[][] {
  const total = ratios.reduce((sum, ratio) => sum + ratio, 0)
  const rowCount = Math.max(1, Math.round(total / ROW_RATIO))
  const rows: number[][] = Array.from({ length: rowCount }, () => [])
  let before = 0
  ratios.forEach((ratio, index) => {
    const row = Math.floor(((before + ratio / 2) / total) * rowCount)
    rows[Math.min(row, rowCount - 1)].push(index)
    before += ratio
  })
  return rows.filter((row) => row.length > 0)
}

/** Rows of photos that keep their own shape and fill the width. Two even columns on phones. */
export function Mosaic({ shots }: { shots: Shot[] }) {
  const ratios = shots.map(({ slot }) => shotRatio(slot))
  return (
    <div className={shots.length % 2 ? 'g-mosaic' : 'g-mosaic is-even'}>
      {toRows(ratios).map((row) => (
        <div key={shots[row[0]].slot}>
          {row.map((index) => (
            <ShotButton
              key={shots[index].slot}
              shots={shots}
              index={index}
              sizes="(max-width: 800px) 50vw, 40vw"
              style={{ '--r': ratios[index] } as CSSProperties}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
