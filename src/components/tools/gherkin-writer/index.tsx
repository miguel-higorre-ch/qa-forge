'use client'

import { useState } from 'react'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Copy, FileText, Loader2 } from 'lucide-react'
import { promptAI } from '@/lib/ai-client'
import { useSettingsStore } from '@/store/settings-store'
import { useToolStore } from '@/store/tool-store'

export default function GherkinWriterPage() {
  const { gherkinWriter: gw, setGherkinWriter } = useToolStore()
  const { input, output, error } = gw
  const setGW = (partial: Partial<typeof gw>) => setGherkinWriter(partial)
  const [loading, setLoading] = useState(false)
  const { modelLoaded } = useSettingsStore()
  const copy = useCopyToClipboard()

  const handleGenerate = async () => {
    if (!modelLoaded) {
      setGW({ error: 'Please load an AI model first using the Model Manager in the sidebar.' })
      return
    }
    if (!input.trim()) {
      setGW({ error: 'Please enter requirements, user stories, or ticket descriptions.' })
      return
    }

    setLoading(true)
    setGW({ error: '' })

    try {
      const result = await promptAI(
        `You are a QA engineer specializing in Behavior-Driven Development (BDD). Convert the given requirements into clean, syntactically correct Gherkin .feature files.

        Rules:
        - Use proper Given/When/Then/And/But syntax
        - Include a Feature: line with a descriptive title
        - Include multiple Scenarios covering happy path, errors, and edge cases
        - Use Scenario Outline with Examples tables where appropriate
        - Do NOT include any explanation outside the Gherkin code block
        - Output ONLY the Gherkin code`,
        `Requirements:\n${input}`
      )
      setGW({ output: result })
    } catch (err) {
      setGW({ error: err instanceof Error ? err.message : 'Failed to generate Gherkin' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <FileText className="h-4 w-4" />
        Transforms requirements into Gherkin feature files
      </div>

      <div className="grid flex-1 grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label>Requirements / User Story</Label>
          <textarea
            value={input}
            onChange={(e) => setGW({ input: e.target.value })}
            placeholder={`As a logged-in user,
I want to reset my password via email,
So that I can regain access to my account.

Acceptance Criteria:
- User enters registered email
- System sends reset link
- Link expires after 24 hours
- New password must meet strength requirements`}
            className="flex-1 resize-none rounded-md border border-input bg-background p-3 font-mono text-sm outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label>Generated Gherkin</Label>
            {output && (
              <Button variant="ghost" size="sm" onClick={() => copy(output, 'Feature')}>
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
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
        {loading ? 'Generating...' : 'Generate Feature File'}
      </Button>
    </div>
  )
}
