import type { CSSProperties } from 'react'

import type { TileColor } from '@/data/types'

const LOGO_COLORS: TileColor[] = [
  'red',
  'teal',
  'blue',
  'gold',
  'purple',
  'gold',
  'pink',
  'blue',
]

type FaceProps = { color: TileColor; tilt?: number; turn?: number; letter?: string }

function Face({ color, tilt = 0, turn, letter }: FaceProps) {
  const style = {
    '--c': `var(--${color})`,
    ...(turn === undefined ? { '--a': `${tilt}deg` } : { '--y': `${turn}deg` }),
  } as unknown as CSSProperties
  return (
    <span className={turn === undefined ? 'g-face' : 'g-face g-side'} style={style}>
      {letter}
    </span>
  )
}

/** A word on the logo's letter blocks. Inside a `.g-drop` section the blocks fall into place on scroll. */
export function WordBlocks({ word, start = 0 }: { word: string; start?: number }) {
  return (
    <div className="g-blocks" aria-hidden>
      {[...word].map((letter, n) => {
        const color = LOGO_COLORS[(start + n) % LOGO_COLORS.length]
        return (
          <div className="g-tilt" key={n}>
            <div className="g-cube" style={{ '--i': start + n } as CSSProperties}>
              <Face color={color} letter={letter} />
              <Face color={color} tilt={-90} />
              <Face color={color} tilt={-270} />
              <Face color={color} turn={90} />
              <Face color={color} turn={-90} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

type RollingBlock = { letter: string; color: TileColor }[]

/** Blocks that roll from one four-letter word to the next as the scene scrolls. */
export function RollingBlocks({ cubes }: { cubes: RollingBlock[] }) {
  return (
    <div className="g-blocks" aria-hidden>
      {cubes.map((faces, n) => (
        <div className="g-tilt" key={n}>
          <div className="g-cube" style={{ '--i': n } as CSSProperties}>
            {faces.map((face, side) => (
              <Face
                key={side}
                color={face.color}
                letter={face.letter}
                tilt={side * -90}
              />
            ))}
            <Face color={faces[0].color} turn={90} />
          </div>
        </div>
      ))}
    </div>
  )
}
