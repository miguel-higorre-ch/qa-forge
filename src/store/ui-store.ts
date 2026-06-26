import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ToolId, Theme } from '@/types/tools'

interface UIState {
  activeToolId: ToolId
  sidebarCollapsed: boolean
  theme: Theme
  commandPaletteOpen: boolean
  modelManagerOpen: boolean
  setActiveTool: (id: ToolId) => void
  toggleSidebar: () => void
  setTheme: (theme: Theme) => void
  setCommandPaletteOpen: (open: boolean) => void
  setModelManagerOpen: (open: boolean) => void
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      activeToolId: 'locator-sanitizer',
      sidebarCollapsed: false,
      theme: 'dark',
      commandPaletteOpen: false,
      modelManagerOpen: false,
      setActiveTool: (id) => set({ activeToolId: id }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setTheme: (theme) => set({ theme }),
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
      setModelManagerOpen: (open) => set({ modelManagerOpen: open }),
    }),
    { name: 'qa-forge-ui' }
  )
)
