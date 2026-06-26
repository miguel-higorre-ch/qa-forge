'use client'

import { useUIStore } from '@/store/ui-store'
import { useTool } from '@/hooks/use-tool'

export function MainContent() {
  const { activeToolId } = useUIStore()
  const ToolComponent = useTool(activeToolId)

  if (!ToolComponent) {
    return (
      <div className="flex flex-1 items-center justify-center text-muted-foreground">
        <p>Loading tool...</p>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto">
      <ToolComponent />
    </div>
  )
}
