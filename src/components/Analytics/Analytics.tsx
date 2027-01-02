import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { initClarity, trackClarityPageView } from '@/lib/analytics/clarity'
import { initGoogleAnalytics, trackContactClick } from '@/lib/analytics/google'

/** Production-only analytics on the public site: Microsoft Clarity and Google Analytics. */
export default function Analytics() {
  const { pathname, search } = useLocation()
  const didInit = useRef(false)

  useEffect(() => {
    if (didInit.current) return
    didInit.current = true
    initClarity()
    initGoogleAnalytics()
  }, [])

  useEffect(() => {
    document.addEventListener('click', trackContactClick)
    return () => document.removeEventListener('click', trackContactClick)
  }, [])

  useEffect(() => {
    const path = `${pathname}${search}`
    trackClarityPageView(path)
  }, [pathname, search])

  return null
}
