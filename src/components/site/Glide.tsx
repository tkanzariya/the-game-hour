import { useEffect } from 'react'

/** How quickly the page catches up with the wheel. Lower glides for longer. */
const CATCH_UP = 5

/** Stretches of the blocks scene (see site.css) where a block is half way through a roll. */
const MID_ROLL = [
  [0.15, 0.36],
  [0.4, 0.61],
  [0.65, 0.86],
] as const

/** True when the pointer is over something that scrolls by itself, such as a dropdown list. */
function insideScroller(target: EventTarget | null): boolean {
  for (
    let el = target as Element | null;
    el && el !== document.body;
    el = el.parentElement
  ) {
    if (
      el.scrollHeight > el.clientHeight + 1 &&
      /auto|scroll/.test(getComputedStyle(el).overflowY)
    ) {
      return true
    }
  }
  return false
}

/**
 * Gliding scroll: a mouse wheel sets where the page should go and it eases there.
 * Touch, keyboard, the scroll bar and "reduce motion" keep the browser's own scrolling.
 */
export function Glide() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let target = 0
    let at = 0
    let frame = 0
    let last = 0
    let direction = 1
    /** False until the page has checked that it is not resting on half-rolled blocks. */
    let settled = true

    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }

    const finishedWord = (): number | null => {
      const scene = document.querySelector<HTMLElement>('.g-scene')
      const length = (scene?.offsetHeight ?? 0) - innerHeight
      if (!scene || length < 1) return null
      const top = scene.getBoundingClientRect().top + scrollY
      const progress = (scrollY - top) / length
      for (const [from, to] of MID_ROLL) {
        if (progress > from && progress < to) {
          return top + length * (direction > 0 ? to + 0.005 : from - 0.005)
        }
      }
      return null
    }

    const step = (now: number) => {
      // Something else moved the page (a new page opened, a form jumped to a field): let it.
      if (Math.abs(scrollY - at) > 2) return stop()
      const seconds = Math.min(now - last, 50) / 1000
      last = now
      at += (target - at) * (1 - Math.exp(-CATCH_UP * seconds))
      const arrived = Math.abs(target - at) < 0.5
      if (arrived) at = target
      scrollTo({ top: at, behavior: 'instant' })
      if (arrived) {
        const next = settled ? null : finishedWord()
        settled = true
        if (next === null) return stop()
        target = next
      }
      frame = requestAnimationFrame(step)
    }

    const onWheel = (event: WheelEvent) => {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.shiftKey ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
        document.body.style.overflow === 'hidden' ||
        document.querySelector('dialog[open]') ||
        insideScroller(event.target)
      ) {
        return
      }
      event.preventDefault()
      const unit = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? innerHeight : 1
      const delta = event.deltaY * unit
      const end = document.documentElement.scrollHeight - innerHeight
      direction = Math.sign(delta) || direction
      settled = false
      target = Math.max(0, Math.min(end, (frame ? target : scrollY) + delta))
      if (!frame) {
        at = scrollY
        last = performance.now()
        frame = requestAnimationFrame(step)
      }
    }

    addEventListener('wheel', onWheel, { passive: false })
    const handOver = ['pointerdown', 'keydown', 'touchstart'] as const
    handOver.forEach((name) => addEventListener(name, stop, { passive: true }))
    return () => {
      stop()
      removeEventListener('wheel', onWheel)
      handOver.forEach((name) => removeEventListener(name, stop))
    }
  }, [])

  return null
}
