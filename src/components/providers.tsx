'use client'

import { useEffect, useCallback } from 'react'
import { useUIStore } from '@/store/ui-store'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Toaster } from '@/components/ui/sonner'

export function Providers({ children }: { children: React.ReactNode }) {
  const { theme } = useUIStore()

  const applyTheme = useCallback((t: string) => {
    const root = document.documentElement
    if (t === 'dark') {
      root.classList.add('dark')
      root.classList.remove('light')
    } else if (t === 'light') {
      root.classList.remove('dark')
      root.classList.add('light')
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      root.classList.toggle('dark', prefersDark)
      root.classList.toggle('light', !prefersDark)
    }
  }, [])

  useEffect(() => {
    applyTheme(theme)
  }, [theme, applyTheme])

  return (
    <TooltipProvider>
      {children}
      <Toaster richColors position="bottom-right" closeButton />
    </TooltipProvider>
  )
}
