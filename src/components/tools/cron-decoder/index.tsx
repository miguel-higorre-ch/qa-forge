'use client'

import { useMemo } from 'react'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Copy, Clock } from 'lucide-react'
import cronstrue from 'cronstrue'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToolStore } from '@/store/tool-store'
import type { CronPlatform } from '@/store/tool-store'

function parseCron(expression: string, platform: CronPlatform): string {
  let expr = expression.trim()

  if (platform === 'github') {
    const match = expr.match(/schedule:\s*-\s*cron:\s*['"](.+)['"]/)
    if (match) expr = match[1]
  }

  if (platform === 'jenkins') {
    const parts = expr.split(/\s+/)
    if (parts.length > 5) {
      expr = parts.slice(0, 5).join(' ')
    }
  }

  return expr
}

function getNextRuns(expression: string, count = 5): string[] {
  // Simple simulation: parse cron fields and generate next times
  const parts = expression.trim().split(/\s+/)
  if (parts.length < 5) return []

  const runs: string[] = []
  const now = new Date()
  let current = new Date(now)

  const [minField, hourField, domField, monthField, dowField] = parts

  for (let i = 0; i < count * 50; i++) {
    current.setMinutes(current.getMinutes() + 1)
    if (
      fieldMatches(current.getMinutes(), minField) &&
      fieldMatches(current.getHours(), hourField) &&
      fieldMatches(current.getDate(), domField) &&
      fieldMatches(current.getMonth() + 1, monthField) &&
      fieldMatches(current.getDay(), dowField)
    ) {
      runs.push(current.toLocaleString())
      if (runs.length >= count) break
    }
  }

  return runs
}

function fieldMatches(value: number, field: string): boolean {
  if (field === '*' || field === '*/1') return true
  if (field.startsWith('*/')) {
    const step = parseInt(field.slice(2))
    return value % step === 0
  }
  if (field.includes(',')) {
    return field.split(',').map(Number).includes(value)
  }
  if (field.includes('-')) {
    const [start, end] = field.split('-').map(Number)
    return value >= start && value <= end
  }
  return parseInt(field) === value
}

function generateYAML(cron: string): string {
  return `name: Scheduled Test Run
on:
  schedule:
    - cron: '${cron}'
  workflow_dispatch:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm test`
}

function generateJenkins(cron: string): string {
  return `pipeline {
    agent any
    triggers {
        cron('${cron}')
    }
    stages {
        stage('Test') {
            steps {
                sh 'npm ci'
                sh 'npm test'
            }
        }
    }
}`
}

export default function CronDecoderPage() {
  const { cronDecoder: cd, setCronDecoder } = useToolStore()
  const { input, platform } = cd
  const setCD = (partial: Partial<typeof cd>) => setCronDecoder(partial)
  const copy = useCopyToClipboard()

  const parsedExpression = useMemo(() => {
    try {
      return parseCron(input, platform)
    } catch {
      return ''
    }
  }, [input, platform])

  const description = useMemo(() => {
    try {
      return cronstrue.toString(parsedExpression)
    } catch {
      return ''
    }
  }, [parsedExpression])

  const nextRuns = useMemo(() => {
    try {
      return getNextRuns(parsedExpression)
    } catch {
      return []
    }
  }, [parsedExpression])

  const pipelineYAML = useMemo(() => {
    if (!parsedExpression) return ''
    return platform === 'github' ? generateYAML(parsedExpression) : generateJenkins(parsedExpression)
  }, [parsedExpression, platform])

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <div className="flex items-center gap-4">
        <Tabs value={platform} onValueChange={(v) => setCD({ platform: v as CronPlatform })}>
          <TabsList>
            <TabsTrigger value="unix">Unix Cron</TabsTrigger>
            <TabsTrigger value="github">GitHub Actions</TabsTrigger>
            <TabsTrigger value="jenkins">Jenkins</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="flex flex-col gap-2">
        <Label>Cron Expression</Label>
        <input
          value={input}
          onChange={(e) => setCD({ input: e.target.value })}
          placeholder={
            platform === 'unix'
              ? '*/15 * * * *'
              : platform === 'github'
                ? "schedule: - cron: '0 6 * * 1-5'"
                : 'H 6 * * 1-5'
          }
          className="h-10 rounded-md border border-input bg-background px-3 font-mono text-sm outline-none focus:ring-1 focus:ring-ring"
        />
      </div>

      {description && (
        <div className="rounded-md border border-border bg-muted/30 p-3 text-sm">
          {description}
        </div>
      )}

      {nextRuns.length > 0 && (
        <div className="flex flex-col gap-2">
          <Label>Next Scheduled Runs</Label>
          <div className="flex flex-wrap gap-2">
            {nextRuns.map((run, i) => (
              <div key={i} className="flex items-center gap-1.5 rounded-md border border-border bg-muted/20 px-2.5 py-1 text-xs font-mono">
                <Clock className="h-3 w-3 text-muted-foreground" />
                {run}
              </div>
            ))}
          </div>
        </div>
      )}

      {pipelineYAML && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label>{platform === 'github' ? 'GitHub Actions Workflow' : 'Jenkins Pipeline'}</Label>
            <Button variant="ghost" size="sm" onClick={() => copy(pipelineYAML, 'Pipeline')}>
              <Copy className="h-3.5 w-3.5" />
            </Button>
          </div>
          <pre className="max-h-48 overflow-auto rounded-md border border-border bg-zinc-950 p-4 font-mono text-sm text-zinc-50">
            {pipelineYAML}
          </pre>
        </div>
      )}
    </div>
  )
}
