'use client'

import { useEffect, useRef, useState } from 'react'
import { useUIStore } from '@/store/ui-store'
import { toolCategories } from '@/lib/tool-registry'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { Search } from 'lucide-react'
import type { ToolId } from '@/types/tools'

export function CommandPalette() {
  const { commandPaletteOpen, setCommandPaletteOpen, setActiveTool } = useUIStore()
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const allTools = toolCategories.flatMap((cat) =>
    cat.tools.map((t) => ({ ...t, category: cat.name }))
  )

  const filtered = query
    ? allTools.filter(
        (t) =>
          t.name.toLowerCase().includes(query.toLowerCase()) ||
          t.description.toLowerCase().includes(query.toLowerCase())
      )
    : allTools

  useEffect(() => {
    if (commandPaletteOpen) {
      setTimeout(() => inputRef.current?.focus(), 50)
      setQuery('')
      setSelectedIndex(0)
    }
  }, [commandPaletteOpen])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((i) => Math.min(i + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      selectTool(filtered[selectedIndex].id)
    }
  }

  const selectTool = (id: ToolId) => {
    setActiveTool(id)
    setCommandPaletteOpen(false)
  }

  return (
    <Dialog open={commandPaletteOpen} onOpenChange={setCommandPaletteOpen}>
      <DialogContent className="top-24 translate-y-0 p-0 sm:max-w-lg">
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0) }}
            onKeyDown={handleKeyDown}
            placeholder="Search tools..."
            className="flex h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
        <div className="max-h-72 overflow-y-auto p-1">
          {filtered.length === 0 && (
            <p className="p-3 text-center text-xs text-muted-foreground">No tools found</p>
          )}
          {filtered.map((tool, index) => (
            <button
              key={tool.id}
              onClick={() => selectTool(tool.id)}
              className={cn(
                'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors',
                index === selectedIndex
                  ? 'bg-accent text-accent-foreground'
                  : 'text-foreground hover:bg-accent/50'
              )}
            >
              <span className="flex flex-1 flex-col">
                <span className="text-sm font-medium">{tool.name}</span>
                <span className="text-xs text-muted-foreground">{tool.category}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="border-t border-border px-3 py-1.5 text-[10px] text-muted-foreground">
          <kbd className="rounded border border-border bg-muted px-1 font-mono">&uarr;</kbd> <kbd className="rounded border border-border bg-muted px-1 font-mono">&darr;</kbd> navigate{' '}
          <kbd className="ml-2 rounded border border-border bg-muted px-1 font-mono">Enter</kbd> select{' '}
          <kbd className="ml-2 rounded border border-border bg-muted px-1 font-mono">Esc</kbd> close
        </div>
      </DialogContent>
    </Dialog>
  )
}
