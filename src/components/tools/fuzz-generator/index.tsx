'use client'

import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Copy, Shuffle } from 'lucide-react'
import { useToolStore } from '@/store/tool-store'

interface Preset {
  name: string
  description: string
  values: string[]
}

const PRESETS: Preset[] = [
  {
    name: 'SQL Injection',
    description: 'Common SQL injection vectors',
    values: [
      "' OR '1'='1",
      "' OR 1=1--",
      "'; DROP TABLE users; --",
      "' UNION SELECT * FROM users--",
      "admin'--",
      "1' OR '1' = '1'",
      "1' AND 1=1--",
      "' OR ''='",
      "'; EXEC xp_cmdshell('dir')--",
      "1; SELECT * FROM admin",
    ],
  },
  {
    name: 'XSS Attacks',
    description: 'Cross-site scripting vectors',
    values: [
      '<script>alert(1)</script>',
      '<img src=x onerror=alert(1)>',
      '<svg onload=alert(1)>',
      'javascript:alert(1)',
      '"><script>alert(1)</script>',
      "';alert(1)//",
      '<ScRiPt>alert(1)</ScRiPt>',
      '<img src="x"<body onload=alert(1)>',
      '<details open ontoggle=alert(1)>',
      '<input onfocus=alert(1) autofocus>',
    ],
  },
  {
    name: 'Boundary Values',
    description: 'String length and numeric boundaries',
    values: [
      '',
      'a',
      'A'.repeat(255),
      'A'.repeat(1000),
      'A'.repeat(10000),
      String(Number.MAX_SAFE_INTEGER),
      String(Number.MIN_SAFE_INTEGER),
      String(0),
      String(-1),
      'null',
      'undefined',
      'NaN',
    ],
  },
  {
    name: 'Special Characters',
    description: 'Unicode and special character strings',
    values: [
      '日本語テスト',
      'मानक हिन्दी',
      '攜帶式裝置',
      'héllo wörld',
      '👋🌍🎉',
      '\x00\x01\x02\x1F',
      '\n\r\t\b\f',
      '\\\'\"\n\r',
      '   ',
      '\u202EReverse',
      '⟨ ⟩ ⟦ ⟧ ⟨ ⟩',
    ],
  },
  {
    name: 'Localized Mocks',
    description: 'Realistic localized test data',
    values: [
      'José García',
      'Müllerstraße 123',
      'CA&A 12345-678',
      '☎ +1 (555) 123-4567',
      'user@müller.de',
      '100,00 €',
      '1.234.567,89',
      '2024-12-31T23:59:59Z',
    ],
  },
]

export default function FuzzGeneratorPage() {
  const { fuzzGenerator: fg, setFuzzGenerator } = useToolStore()
  const { generated } = fg
  const copy = useCopyToClipboard()

  const handlePreset = (preset: Preset) => {
    setFuzzGenerator({ generated: preset.values })
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <Label>Data Presets</Label>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
        {PRESETS.map((preset) => (
          <button
            key={preset.name}
            onClick={() => handlePreset(preset)}
            className="flex flex-col gap-1 rounded-md border border-border bg-muted/20 p-3 text-left transition-colors hover:bg-muted/40"
          >
            <span className="text-sm font-medium">{preset.name}</span>
            <span className="text-[10px] text-muted-foreground">{preset.description}</span>
          </button>
        ))}
      </div>

      {generated.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label>Generated Values ({generated.length})</Label>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setFuzzGenerator({ generated: [] })}>
                Clear
              </Button>
              <Button variant="ghost" size="sm" onClick={() => copy(generated.join('\n'), 'Values')}>
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
          <div className="max-h-64 overflow-auto rounded-md border border-border bg-zinc-950 p-3 font-mono text-xs text-zinc-50">
            {generated.map((val, i) => (
              <div key={i} className="flex items-center gap-2 border-b border-border/50 py-1 last:border-0">
                <span className="w-6 flex-shrink-0 text-zinc-500">{i + 1}</span>
                <span className="break-all">{val}</span>
                <button
                  onClick={() => copy(val)}
                  className="ml-auto flex-shrink-0 text-zinc-500 hover:text-zinc-300"
                >
                  <Copy className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
