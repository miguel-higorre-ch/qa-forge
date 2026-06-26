'use client'

import { useEffect } from 'react'
import { useUIStore } from '@/store/ui-store'
import { Sidebar } from '@/components/layout/sidebar'
import { Header } from '@/components/layout/header'
import { MainContent } from '@/components/layout/main-content'
import { CommandPalette } from '@/components/layout/command-palette'
import { ModelManager } from '@/components/layout/model-manager'

export default function Home() {
  const { setCommandPaletteOpen } = useUIStore()

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandPaletteOpen(true)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [setCommandPaletteOpen])

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <MainContent />
      </div>
      <CommandPalette />
      <ModelManager />
    </div>
  )
}
