import { useLayoutEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { OpsAuthProvider } from '@/lib/ops/auth'
import { OpsToastProvider } from '@/lib/ops/toast'

export default function OpsRoot() {
  // Switches on the admin look (src/styles/ops.css), also for tips rendered outside the page.
  useLayoutEffect(() => {
    document.documentElement.classList.add('ops')
    return () => document.documentElement.classList.remove('ops')
  }, [])

  return (
    <OpsAuthProvider>
      <OpsToastProvider>
        <Outlet />
      </OpsToastProvider>
    </OpsAuthProvider>
  )
}
