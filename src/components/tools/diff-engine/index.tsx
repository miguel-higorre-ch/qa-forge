'use client'

import { useMemo } from 'react'
import { diffChars, diffLines, type Change } from 'diff'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToolStore } from '@/store/tool-store'
import type { DiffMode } from '@/store/tool-store'

function DiffView({ changes }: { changes: Change[] }) {
  return (
    <div className="flex-1 overflow-auto rounded-md border border-border bg-zinc-950 p-4 font-mono text-sm leading-6">
      {changes.map((part, i) => {
        if (part.added) {
          return (
            <span key={i} className="bg-emerald-500/20 text-emerald-400">
              {part.value}
            </span>
          )
        }
        if (part.removed) {
          return (
            <span key={i} className="bg-red-500/20 text-red-400 line-through">
              {part.value}
            </span>
          )
        }
        return <span key={i} className="text-zinc-300">{part.value}</span>
      })}
    </div>
  )
}

function LineDiffView({ changes }: { changes: Change[] }) {
  return (
    <div className="flex-1 overflow-auto rounded-md border border-border bg-zinc-950 font-mono text-sm">
      {changes.map((part, i) => {
        const lines = part.value.split('\n').filter(Boolean)
        const bg = part.added
          ? 'bg-emerald-500/10'
          : part.removed
            ? 'bg-red-500/10'
            : ''

        return (
          <div key={i}>
            {lines.map((line, j) => (
              <div
                key={j}
                className={`flex gap-2 px-4 py-0.5 leading-6 ${bg} ${
                  part.added ? 'text-emerald-400' : part.removed ? 'text-red-400' : 'text-zinc-300'
                }`}
              >
                <span className="w-8 flex-shrink-0 text-right text-zinc-600 select-none">
                  {part.added ? '+' : part.removed ? '-' : ' '}
                </span>
                <span className="flex-1">{line}</span>
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}

export default function DiffEnginePage() {
  const { diffEngine: de, setDiffEngine } = useToolStore()
  const { left, right, mode } = de
  const setDE = (partial: Partial<typeof de>) => setDiffEngine(partial)

  const changes = useMemo(() => {
    if (!left && !right) return []
    return mode === 'chars' ? diffChars(left, right) : diffLines(left, right)
  }, [left, right, mode])

  const stats = useMemo(() => {
    let additions = 0
    let removals = 0
    for (const c of changes) {
      if (c.added) additions += c.value.length
      if (c.removed) removals += c.value.length
    }
    return { additions, removals }
  }, [changes])

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <div className="flex items-center justify-between">
        <Tabs value={mode} onValueChange={(v) => setDE({ mode: v as DiffMode })}>
          <TabsList>
            <TabsTrigger value="lines">Line Diff</TabsTrigger>
            <TabsTrigger value="chars">Character Diff</TabsTrigger>
          </TabsList>
        </Tabs>
        {changes.length > 0 && (
          <div className="flex gap-3 text-xs">
            <span className="text-emerald-400">+{stats.additions}</span>
            <span className="text-red-400">-{stats.removals}</span>
          </div>
        )}
      </div>

      <div className="grid flex-1 grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label>Original</Label>
          <textarea
            value={left}
            onChange={(e) => setDE({ left: e.target.value })}
            placeholder='{"status": "ok"}'
            className="flex-1 resize-none rounded-md border border-input bg-background p-3 font-mono text-sm outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>Modified</Label>
          <textarea
            value={right}
            onChange={(e) => setDE({ right: e.target.value })}
            placeholder='{"status": "success", "code": 200}'
            className="flex-1 resize-none rounded-md border border-input bg-background p-3 font-mono text-sm outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
      </div>

      {changes.length > 0 && (
        <div className="flex flex-col gap-2">
          <Label>Diff</Label>
          {mode === 'lines' ? (
            <LineDiffView changes={changes} />
          ) : (
            <DiffView changes={changes} />
          )}
        </div>
      )}
    </div>
  )
}
