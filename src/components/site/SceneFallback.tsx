import { useEffect } from 'react'

/**
 * Browsers without scroll-driven CSS (Firefox, iPhones before iOS 26): write each scene's progress,
 * 0 to 1, into --p. The same keyframes follow it, see the end of site.css. Does nothing elsewhere.
 */
export function SceneFallback() {
  useEffect(() => {
    if (
      CSS.supports('animation-timeline', 'view()') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }
    let frame = 0
    const update = () => {
      frame = 0
      document.querySelectorAll<HTMLElement>('[data-scene]').forEach((scene) => {
        const { top, height } = scene.getBoundingClientRect()
        if (top > innerHeight || top + height < 0) return
        const progress =
          scene.dataset.scene === 'entry'
            ? (innerHeight - top) / Math.min(height, innerHeight)
            : -top / (height - innerHeight)
        scene.style.setProperty('--p', Math.min(Math.max(progress, 0), 1).toFixed(4))
      })
    }
    const queue = () => {
      frame ||= requestAnimationFrame(update)
    }
    update()
    addEventListener('scroll', queue, { passive: true })
    addEventListener('resize', queue)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('scroll', queue)
      removeEventListener('resize', queue)
    }
  }, [])

  return null
}
