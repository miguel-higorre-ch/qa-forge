'use client'

import { useState } from 'react'
import { useUIStore } from '@/store/ui-store'
import { useSettingsStore, WEBLLM_DEFAULTS } from '@/store/settings-store'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { toolCategories } from '@/lib/tool-registry'
import {
  PanelLeftClose,
  PanelLeft,
  Brain,
  ChevronDown,
  ChevronRight,
  Code2,
  Braces,
  Clock,
  GitCompareArrows,
  KeyRound,
  Shuffle,
  Sparkles,
  FileText,
  ListChecks,
  Shield,
  Terminal,
} from 'lucide-react'
import type { ToolId } from '@/types/tools'

const toolIconMap: Record<ToolId, React.ComponentType<{ className?: string }>> = {
  'locator-sanitizer': Code2,
  'json-converter': Braces,
  'cron-decoder': Clock,
  'diff-engine': GitCompareArrows,
  'jwt-decoder': KeyRound,
  'fuzz-generator': Shuffle,
  'html-locator': Sparkles,
  'gherkin-writer': FileText,
  'scenario-brainstormer': ListChecks,
  'log-masker': Shield,
  'curl-converter': Terminal,
}

export function Sidebar() {
  const { activeToolId, sidebarCollapsed, setActiveTool, toggleSidebar, setModelManagerOpen } =
    useUIStore()
  const { modelLoaded, provider } = useSettingsStore()
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    () => new Set(toolCategories.map((c) => c.id))
  )

  const toggleCategory = (id: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <aside
      className={cn(
        'flex flex-col border-r border-border bg-sidebar transition-all duration-200',
        sidebarCollapsed ? 'w-14' : 'w-60'
      )}
    >
      <div className="flex h-14 items-center gap-2 border-b border-border px-3">
        {!sidebarCollapsed && (
          <span className="flex items-center gap-2 text-sm font-semibold text-sidebar-foreground">
            <Brain className="h-5 w-5 text-primary" />
            QA-Forge
          </span>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className={cn('ml-auto h-7 w-7', sidebarCollapsed && 'mx-auto')}
        >
          {sidebarCollapsed ? <PanelLeft className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </Button>
      </div>

      <ScrollArea className="flex-1 px-2 py-2">
        {toolCategories.map((category) => (
          <div key={category.id} className="mb-1">
            {!sidebarCollapsed && (
              <button
                onClick={() => toggleCategory(category.id)}
                className="flex w-full items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-muted-foreground hover:text-sidebar-foreground"
              >
                {expandedCategories.has(category.id) ? (
                  <ChevronDown className="h-3 w-3" />
                ) : (
                  <ChevronRight className="h-3 w-3" />
                )}
                {category.name}
              </button>
            )}
            <div className={cn(sidebarCollapsed && 'flex flex-col items-center gap-1 py-1')}>
              {category.tools.map((tool) => {
                const Icon = toolIconMap[tool.id]
                return (
                  <button
                    key={tool.id}
                    onClick={() => setActiveTool(tool.id)}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors',
                      activeToolId === tool.id
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                        : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground',
                      sidebarCollapsed && 'justify-center px-2 py-2'
                    )}
                    title={sidebarCollapsed ? tool.name : undefined}
                  >
                    <Icon className="h-4 w-4 flex-shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{tool.name}</span>}
                  </button>
                )
              })}
            </div>
            {!sidebarCollapsed && <Separator className="my-1" />}
          </div>
        ))}
      </ScrollArea>

      {!sidebarCollapsed && (
        <div className="border-t border-border p-3">
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start gap-2 text-xs"
            onClick={() => setModelManagerOpen(true)}
          >
            <Brain className="h-3.5 w-3.5" />
            {modelLoaded ? `${provider === 'webllm' ? 'WebLLM' : provider === 'ollama' ? 'Ollama' : 'LM Studio'} Ready` : 'Load AI Model'}
          </Button>
        </div>
      )}
    </aside>
  )
}
