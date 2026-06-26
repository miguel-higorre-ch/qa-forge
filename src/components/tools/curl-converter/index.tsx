'use client'

import { useMemo } from 'react'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Copy, Terminal } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToolStore } from '@/store/tool-store'
import type { CurlLang } from '@/store/tool-store'

type OutputLang = CurlLang

interface ParsedCurl {
  method: string
  url: string
  headers: Record<string, string>
  body: string
}

function parseCurl(curl: string): ParsedCurl | null {
  let method = 'GET'
  let url = ''
  const headers: Record<string, string> = {}
  let body = ''

  // Remove line continuations and collapse
  let cleaned = curl.replace(/\\\n/g, ' ').replace(/\\\r\n/g, ' ').trim()

  // Extract URL (first quoted string after curl)
  const urlMatch = cleaned.match(/curl\s+['"]([^'"]+)['"]/)
  if (!urlMatch) {
    // Try without quotes
    const urlMatch2 = cleaned.match(/curl\s+(\S+)/)
    if (urlMatch2) url = urlMatch2[1]
  } else {
    url = urlMatch[1]
  }

  if (!url) return null

  // Extract method
  const methodMatch = cleaned.match(/-X\s+['"]?(\w+)['"]?/)
  if (methodMatch) method = methodMatch[1].toUpperCase()

  // Extract headers
  const headerRegex = /-H\s+['"]([^'"]+)['"]/g
  let hMatch
  while ((hMatch = headerRegex.exec(cleaned)) !== null) {
    const colonIndex = hMatch[1].indexOf(':')
    if (colonIndex > 0) {
      const key = hMatch[1].slice(0, colonIndex).trim()
      const value = hMatch[1].slice(colonIndex + 1).trim()
      headers[key] = value
    }
  }

  // Extract body
  const bodyMatch = cleaned.match(/--data(?:-raw)?\s+['"]([^'"]+)['"]/)
  if (bodyMatch) {
    body = bodyMatch[1]
    if (method === 'GET') method = 'POST'
  }

  return { method, url, headers, body }
}

function generateAxios(parsed: ParsedCurl): string {
  const lines: string[] = [
    `import axios from 'axios';`,
    ``,
    `const response = await axios({`,
    `  method: '${parsed.method.toLowerCase()}',`,
    `  url: '${parsed.url}',`,
  ]

  if (Object.keys(parsed.headers).length > 0) {
    lines.push(`  headers: ${JSON.stringify(parsed.headers, null, 4).replace(/\n/g, '\n  ')},`)
  }

  if (parsed.body) {
    try {
      const parsedBody = JSON.parse(parsed.body)
      lines.push(`  data: ${JSON.stringify(parsedBody, null, 4).replace(/\n/g, '\n  ')},`)
    } catch {
      lines.push(`  data: '${parsed.body.replace(/'/g, "\\'")}',`)
    }
  }

  lines.push('});')
  lines.push('')
  lines.push('console.log(response.data);')

  return lines.join('\n')
}

function generatePython(parsed: ParsedCurl): string {
  const lines: string[] = [
    'import requests',
    '',
    `url = '${parsed.url}'`,
  ]

  if (Object.keys(parsed.headers).length > 0) {
    lines.push(`headers = ${JSON.stringify(parsed.headers, null, 4).replace(/\n/g, '\n')}`)
  }

  if (parsed.body) {
    try {
      const parsedBody = JSON.parse(parsed.body)
      lines.push(`json_data = ${JSON.stringify(parsedBody, null, 4).replace(/\n/g, '\n')}`)
      lines.push('')
      lines.push(`response = requests.${parsed.method.toLowerCase()}(url, headers=headers, json=json_data)`)
    } catch {
      lines.push(`data = '${parsed.body.replace(/'/g, "\\'")}'`)
      lines.push('')
      lines.push(`response = requests.${parsed.method.toLowerCase()}(url, headers=headers, data=data)`)
    }
  } else {
    lines.push('')
    lines.push(`response = requests.${parsed.method.toLowerCase()}(url, headers=headers)`)
  }

  lines.push('print(response.status_code)')
  lines.push('print(response.text)')

  return lines.join('\n')
}

function generateRestAssured(parsed: ParsedCurl): string {
  const lines: string[] = [
    'import io.restassured.RestAssured.*;',
    'import static io.restassured.matcher.RestAssuredMatchers.*;',
    'import static org.hamcrest.Matchers.*;',
    '',
    'given()',
  ]

  if (Object.keys(parsed.headers).length > 0) {
    lines.push(`  .headers(${Object.entries(parsed.headers).map(([k, v]) => `"${k}", "${v}"`).join(',\n    ')})`)
  }

  if (parsed.body) {
    lines.push(`  .body("${parsed.body.replace(/"/g, '\\"')}")`)
  }

  lines.push(`  .when()`)
  lines.push(`  .${parsed.method.toLowerCase()}("${parsed.url}")`)
  lines.push(`  .then()`)
  lines.push(`  .statusCode(200)`)

  return lines.join('\n')
}

export default function CurlConverterPage() {
  const { curlConverter: cc, setCurlConverter } = useToolStore()
  const { input, lang, error } = cc
  const setCC = (partial: Partial<typeof cc>) => setCurlConverter(partial)
  const copy = useCopyToClipboard()

  const parsed = useMemo(() => parseCurl(input), [input])

  const output = useMemo(() => {
    if (!parsed) return ''
    switch (lang) {
      case 'axios':
        return generateAxios(parsed)
      case 'python':
        return generatePython(parsed)
      case 'restassured':
        return generateRestAssured(parsed)
    }
  }, [parsed, lang])

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <div className="flex items-center gap-4">
        <Select value={lang} onValueChange={(v) => setCC({ lang: v as CurlLang })}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="axios">Axios (TS)</SelectItem>
            <SelectItem value="python">Python Requests</SelectItem>
            <SelectItem value="restassured">Java RestAssured</SelectItem>
          </SelectContent>
        </Select>
        {parsed && (
          <span className="text-xs text-muted-foreground">
            {parsed.method} {parsed.url}
          </span>
        )}
      </div>

      <div className="grid flex-1 grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label>cURL Command</Label>
          <textarea
            value={input}
            onChange={(e) => { setCC({ input: e.target.value, error: '' }) }}
            placeholder={`curl 'https://api.example.com/users' \\
  -H 'Authorization: Bearer token123' \\
  -H 'Content-Type: application/json' \\
  -d '{"name": "John"}'`}
            className="flex-1 resize-none rounded-md border border-input bg-background p-3 font-mono text-xs outline-none focus:ring-1 focus:ring-ring"
          />
          {!parsed && input && (
            <p className="text-xs text-destructive">Could not parse cURL command</p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label>Generated Code</Label>
            {output && (
              <Button variant="ghost" size="sm" onClick={() => copy(output, 'Code')}>
                <Copy className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
          <pre className="flex-1 overflow-auto rounded-md border border-border bg-zinc-950 p-4 font-mono text-sm text-zinc-50">
            {output || <span className="text-muted-foreground">Waiting for input...</span>}
          </pre>
        </div>
      </div>
    </div>
  )
}
