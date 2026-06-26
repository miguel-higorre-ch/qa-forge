'use client'

import { useState } from 'react'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Copy, ListChecks, Loader2 } from 'lucide-react'
import { promptAI } from '@/lib/ai-client'
import { useSettingsStore } from '@/store/settings-store'
import { useToolStore } from '@/store/tool-store'

export default function ScenarioBrainstormerPage() {
  const { scenarioBrainstormer: sb, setScenarioBrainstormer } = useToolStore()
  const { input, output, error } = sb
  const setSB = (partial: Partial<typeof sb>) => setScenarioBrainstormer(partial)
  const [loading, setLoading] = useState(false)
  const { modelLoaded } = useSettingsStore()
  const copy = useCopyToClipboard()

  const handleGenerate = async () => {
    if (!modelLoaded) {
      setSB({ error: 'Please load an AI model first using the Model Manager in the sidebar.' })
      return
    }
    if (!input.trim()) {
      setSB({ error: 'Please enter a feature summary.' })
      return
    }

    setLoading(true)
    setSB({ error: '' })

    try {
      const result = await promptAI(
        `You are a senior QA strategist. Given a feature description, generate an exhaustive testing matrix.

        Format your response in these sections:

        ## Positive Test Cases
        - (list each scenario with expected result)

        ## Negative Test Cases
        - (list each scenario with expected error/behavior)

        ## Integration Test Cases
        - (list scenarios involving external systems, APIs, or data flow)

        ## Edge Cases
        - (boundary values, empty states, concurrent access, timing issues)

        ## Security / Compliance
        - (auth bypass, injection, data leakage, rate limiting)

        Be thorough. Cover all realistic scenarios a production QA run would include.`,
        `Feature: ${input}`
      )
      setSB({ output: result })
    } catch (err) {
      setSB({ error: err instanceof Error ? err.message : 'Failed to generate scenarios' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <ListChecks className="h-4 w-4" />
        Generates exhaustive test case matrices from feature descriptions
      </div>

      <div className="grid flex-1 grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label>Feature Summary</Label>
          <textarea
            value={input}
            onChange={(e) => setSB({ input: e.target.value })}
            placeholder="User profile management: users can update their display name, email, and profile photo. Changes are validated before saving and audit-logged."
            className="flex-1 resize-none rounded-md border border-input bg-background p-3 font-mono text-sm outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label>Test Scenario Matrix</Label>
            {output && (
              <Button variant="ghost" size="sm" onClick={() => copy(output, 'Scenarios')}>
                <Copy className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
          <pre className="flex-1 overflow-auto rounded-md border border-border bg-zinc-950 p-4 font-mono text-sm text-zinc-50 whitespace-pre-wrap">
            {output || <span className="text-muted-foreground">Waiting for input...</span>}
          </pre>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
          {error}
        </div>
      )}

      <Button onClick={handleGenerate} disabled={loading} className="gap-2 self-start">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ListChecks className="h-4 w-4" />}
        {loading ? 'Generating...' : 'Brainstorm Scenarios'}
      </Button>
    </div>
  )
}
