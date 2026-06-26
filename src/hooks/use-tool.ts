'use client'

import { useEffect, useState, type ComponentType } from 'react'
import type { ToolId } from '@/types/tools'

const toolModules: Record<ToolId, () => Promise<{ default: ComponentType }>> = {
  'locator-sanitizer': () => import('@/components/tools/locator-sanitizer'),
  'json-converter': () => import('@/components/tools/json-converter'),
  'cron-decoder': () => import('@/components/tools/cron-decoder'),
  'diff-engine': () => import('@/components/tools/diff-engine'),
  'jwt-decoder': () => import('@/components/tools/jwt-decoder'),
  'fuzz-generator': () => import('@/components/tools/fuzz-generator'),
  'html-locator': () => import('@/components/tools/html-locator'),
  'gherkin-writer': () => import('@/components/tools/gherkin-writer'),
  'scenario-brainstormer': () => import('@/components/tools/scenario-brainstormer'),
  'log-masker': () => import('@/components/tools/log-masker'),
  'curl-converter': () => import('@/components/tools/curl-converter'),
}

export function useTool(toolId: ToolId): ComponentType | null {
  const [Component, setComponent] = useState<ComponentType | null>(null)

  useEffect(() => {
    const loader = toolModules[toolId]
    if (!loader) {
      setComponent(null)
      return
    }

    let cancelled = false
    loader().then((mod) => {
      if (!cancelled) setComponent(() => mod.default)
    })

    return () => { cancelled = true }
  }, [toolId])

  return Component
}
