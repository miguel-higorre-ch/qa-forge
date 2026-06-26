'use client'

import { useUIStore } from '@/store/ui-store'
import { toolCategories } from '@/lib/tool-registry'
import { Button } from '@/components/ui/button'
import { Sun, Moon, Command } from 'lucide-react'

export function Header() {
  const { activeToolId, theme, setTheme, setCommandPaletteOpen } = useUIStore()

  const activeTool = toolCategories
    .flatMap((c) => c.tools)
    .find((t) => t.id === activeToolId)

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-background px-4">
      <div className="flex items-center gap-3">
        <h1 className="text-sm font-semibold text-foreground">{activeTool?.name ?? 'QA-Forge'}</h1>
        {activeTool && (
          <span className="hidden text-xs text-muted-foreground md:inline">{activeTool.description}</span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-xs text-muted-foreground"
          onClick={() => setCommandPaletteOpen(true)}
        >
          <Command className="h-3.5 w-3.5" />
          <kbd className="rounded border border-border bg-muted px-1 font-mono text-[10px]">K</kbd>
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
      </div>
    </header>
  )
}
