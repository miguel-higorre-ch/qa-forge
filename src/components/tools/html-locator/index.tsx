'use client'

import { useState } from 'react'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Copy, Sparkles, Loader2 } from 'lucide-react'
import { promptAI } from '@/lib/ai-client'
import { useSettingsStore } from '@/store/settings-store'
import { useToolStore } from '@/store/tool-store'

export default function HtmlLocatorPage() {
  const { htmlLocator: hl, setHtmlLocator } = useToolStore()
  const { html, target, output, error } = hl
  const setHL = (partial: Partial<typeof hl>) => setHtmlLocator(partial)
  const [loading, setLoading] = useState(false)
  const { modelLoaded } = useSettingsStore()
  const copy = useCopyToClipboard()

  const handleGenerate = async () => {
    if (!modelLoaded) {
      setHL({ error: 'Please load an AI model first using the Model Manager in the sidebar.' })
      return
    }
    if (!html.trim() || !target.trim()) {
      setHL({ error: 'Please provide HTML snippet and describe the target element.' })
      return
    }

    setLoading(true)
    setHL({ error: '' })

    try {
      const result = await promptAI(
        `You are a QA automation expert. Given an HTML fragment and a target element description, generate resilient locator recommendations for Playwright and Cypress.

        Rules:
        - Prefer data-testid, role, label, text content, and visible selectors over brittle CSS classes or nth-child
        - Output format: first list the recommended locators, then explain why each is resilient
        - Include both Playwright and Cypress syntax examples`,
        `HTML:\n${html}\n\nTarget element description: ${target}`
      )
      setHL({ output: result })
    } catch (err) {
      setHL({ error: err instanceof Error ? err.message : 'Failed to generate locators' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Sparkles className="h-4 w-4" />
        Powered by local AI (runs in-browser)
      </div>

      <div className="grid flex-1 grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label>HTML Fragment</Label>
          <textarea
            value={html}
            onChange={(e) => setHL({ html: e.target.value })}
            placeholder='<div class="form-group">
  <button id="save-btn" class="btn btn-primary">Save</button>
  <button class="btn btn-secondary" onclick="cancel()">Cancel</button>
</div>'
            className="flex-1 resize-none rounded-md border border-input bg-background p-3 font-mono text-sm outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>Target Element Description</Label>
          <textarea
            value={target}
            onChange={(e) => setHL({ target: e.target.value })}
            placeholder='The primary save/submit button, not the cancel button'
            className="flex-1 resize-none rounded-md border border-input bg-background p-3 font-mono text-sm outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
          {error}
        </div>
      )}

      <Button onClick={handleGenerate} disabled={loading} className="gap-2 self-start">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        {loading ? 'Generating...' : 'Generate Locators'}
      </Button>

      {output && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label>AI Recommendations</Label>
            <Button variant="ghost" size="sm" onClick={() => copy(output, 'Locators')}>
              <Copy className="h-3.5 w-3.5" />
            </Button>
          </div>
          <pre className="max-h-64 overflow-auto rounded-md border border-border bg-zinc-950 p-4 font-mono text-sm text-zinc-50 whitespace-pre-wrap">
            {output}
          </pre>
        </div>
      )}
    </div>
  )
}
