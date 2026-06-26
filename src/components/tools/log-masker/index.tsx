'use client'

import { useMemo } from 'react'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Copy, Eye, EyeOff, Shield } from 'lucide-react'
import { useToolStore } from '@/store/tool-store'

interface MaskRule {
  id: string
  name: string
  pattern: RegExp
  replacement: string
  enabled: boolean
}

const DEFAULT_RULES: MaskRule[] = [
  { id: 'email', name: 'Email Addresses', pattern: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, replacement: '***@***.***', enabled: true },
  { id: 'ip', name: 'IP Addresses', pattern: /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g, replacement: '***.***.***.***', enabled: true },
  { id: 'ipv6', name: 'IPv6 Addresses', pattern: /\b(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}\b/g, replacement: '****:****:****:****', enabled: true },
  { id: 'creditcard', name: 'Credit Cards', pattern: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g, replacement: '****-****-****-****', enabled: true },
  { id: 'token', name: 'Bearer Tokens', pattern: /(Bearer\s+)[a-zA-Z0-9._-]+/g, replacement: '$1***masked***', enabled: true },
  { id: 'aws', name: 'AWS Keys', pattern: /(AKIA[0-9A-Z]{16})/g, replacement: 'AKIA***MASKED***', enabled: true },
  { id: 'ssn', name: 'SSN / SIN', pattern: /\b\d{3}-\d{2}-\d{4}\b/g, replacement: '***-**-****', enabled: true },
  { id: 'phone', name: 'Phone Numbers', pattern: /\b\+?\d{1,3}[\s-]?\(?\d{2,4}\)?[\s-]?\d{2,4}[\s-]?\d{2,4}\b/g, replacement: '+*-***-***-****', enabled: true },
]

export default function LogMaskerPage() {
  const { logMasker: lm, setLogMasker } = useToolStore()
  const { input, showOriginal, ruleEnabled } = lm
  const setLM = (partial: Partial<typeof lm>) => setLogMasker(partial)

  const rules = useMemo(() =>
    DEFAULT_RULES.map((r) => ({ ...r, enabled: ruleEnabled[r.id] ?? true })),
    [ruleEnabled]
  )
  const copy = useCopyToClipboard()

  const maskedOutput = useMemo(() => {
    let result = input
    for (const rule of rules) {
      if (rule.enabled) {
        result = result.replace(rule.pattern, rule.replacement)
      }
    }
    return result
  }, [input, rules])

  const toggleRule = (id: string) => {
    setLM({ ruleEnabled: { ...ruleEnabled, [id]: !(ruleEnabled[id] ?? true) } })
  }

  const matchCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const rule of rules) {
      if (rule.enabled) {
        const matches = input.match(rule.pattern)
        if (matches) counts[rule.name] = matches.length
      }
    }
    return counts
  }, [input, rules])

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Shield className="h-4 w-4" />
        Strip PII from logs before sharing in public bug trackers
      </div>

      <div className="flex flex-wrap gap-2">
        {rules.map((rule) => (
          <button
            key={rule.id}
            onClick={() => toggleRule(rule.id)}
            className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors ${
              rule.enabled
                ? 'border-primary/30 bg-primary/10 text-primary'
                : 'border-border text-muted-foreground hover:border-muted-foreground/30'
            }`}
          >
            {rule.enabled ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            {rule.name}
          </button>
        ))}
      </div>

      {Object.entries(matchCounts).length > 0 && (
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          {Object.entries(matchCounts).map(([name, count]) => (
            <span key={name}>
              {name}: {count} match{count !== 1 ? 'es' : ''}
            </span>
          ))}
        </div>
      )}

      <div className="grid flex-1 grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label>Raw Logs</Label>
          <textarea
            value={input}
            onChange={(e) => setLM({ input: e.target.value })}
            placeholder={`[ERROR] 2024-03-15 10:30:45 - User john.doe@company.com from IP 192.168.1.1
  Token: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0
  Credit Card: 4111-1111-1111-1111
  AWS Key: AKIAIOSFODNN7EXAMPLE`}
            className="flex-1 resize-none rounded-md border border-input bg-background p-3 font-mono text-xs outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label>Masked Output</Label>
            <Button variant="ghost" size="sm" onClick={() => copy(maskedOutput, 'Logs')}>
              <Copy className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="flex-1 overflow-auto rounded-md border border-border bg-zinc-950 p-3 font-mono text-xs text-zinc-50 whitespace-pre-wrap">
            {maskedOutput || <span className="text-muted-foreground">Waiting for input...</span>}
          </div>
        </div>
      </div>
    </div>
  )
}
