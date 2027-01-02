import { Closing, WordBlocks } from '@/components/site'
import { getFooterCta } from '@/lib/navigation'

export default function HomeFinalCta() {
  return (
    <Closing title={getFooterCta().headline} slot="homepage-hero">
      <div className="g-rows">
        <WordBlocks word="GAME" />
        <WordBlocks word="HOUR" start={4} />
      </div>
    </Closing>
  )
}
