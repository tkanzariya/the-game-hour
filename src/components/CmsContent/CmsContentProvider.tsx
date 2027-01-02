import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import {
  getCmsContentPayload,
  isCmsContentReachable,
  loadCmsContent,
  type CmsContentPayload,
} from '@/lib/cms-content'

type CmsContentContextValue = {
  loaded: boolean
  reachable: boolean
  content: CmsContentPayload | null
  refresh: () => Promise<void>
}

const CmsContentContext = createContext<CmsContentContextValue | null>(null)

export function CmsContentProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(isCmsContentReachable())
  const [reachable, setReachable] = useState(isCmsContentReachable())
  const [content, setContent] = useState<CmsContentPayload | null>(
    getCmsContentPayload(),
  )

  const refresh = async (): Promise<void> => {
    const next = await loadCmsContent(true)
    // A new object each time, so pages using useSiteData() pick up the new values.
    setContent(next ? { ...next } : next)
    setReachable(isCmsContentReachable())
    setLoaded(true)
  }

  useEffect(() => {
    void refresh()
  }, [])

  return (
    <CmsContentContext.Provider value={{ loaded, reachable, content, refresh }}>
      {children}
    </CmsContentContext.Provider>
  )
}

export function useCmsContent(): CmsContentContextValue {
  const ctx = useContext(CmsContentContext)
  if (!ctx) {
    return {
      loaded: isCmsContentReachable(),
      reachable: isCmsContentReachable(),
      content: getCmsContentPayload(),
      refresh: async () => {
        await loadCmsContent(true)
      },
    }
  }
  return ctx
}
