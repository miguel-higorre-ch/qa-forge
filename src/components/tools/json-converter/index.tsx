'use client'

import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Copy, ArrowRight } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToolStore } from '@/store/tool-store'
import type { OutputLang } from '@/store/tool-store'

function toPascalCase(str: string): string {
  return str
    .replace(/[^a-zA-Z0-9_]/g, '_')
    .split(/_+/)
    .filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join('')
}

function inferType(value: unknown): string {
  if (value === null) return 'unknown'
  if (Array.isArray(value)) {
    if (value.length > 0) return `${inferType(value[0])}[]`
    return 'unknown[]'
  }
  switch (typeof value) {
    case 'string':
      try {
        new URL(value)
        return 'string'
      } catch {
        return 'string'
      }
    case 'number':
      return Number.isInteger(value) ? 'number' : 'number'
    case 'boolean':
      return 'boolean'
    case 'object':
      return 'Record<string, unknown>'
    default:
      return 'unknown'
  }
}

function generateTS(obj: Record<string, unknown>, name: string): string {
  const lines: string[] = [`export interface ${toPascalCase(name)} {`]
  for (const [key, value] of Object.entries(obj)) {
    const type = key === 'id' ? 'string' : inferType(value)
    lines.push(`  ${key}: ${type};`)
  }
  lines.push('}')
  return lines.join('\n')
}

function generateJava(obj: Record<string, unknown>, name: string): string {
  const lines: string[] = [
    'import lombok.Data;',
    'import com.fasterxml.jackson.annotation.JsonProperty;',
    '',
    '@Data',
    `public class ${toPascalCase(name)} {`,
  ]
  for (const [key, value] of Object.entries(obj)) {
    const type = mapToJavaType(inferType(value))
    const annotation = key.includes('_') ? `  @JsonProperty("${key}")\n` : ''
    lines.push(`${annotation}  private ${type} ${key.replace(/_(.)/g, (_, c) => c.toUpperCase())};`)
  }
  lines.push('}')
  return lines.join('\n')
}

function generatePython(obj: Record<string, unknown>, name: string): string {
  const lines: string[] = [
    'from pydantic import BaseModel, Field',
    'from typing import Optional, List, Dict, Any',
    '',
    `class ${toPascalCase(name)}(BaseModel):`,
  ]
  for (const [key, value] of Object.entries(obj)) {
    const type = mapToPythonType(inferType(value))
    const defaultVal = value === null ? ' = None' : key === 'id' ? " = ''" : ''
    const field = key.includes('_') ? ` = Field(alias="${key}")` : ''
    lines.push(`    ${key}: ${type}${defaultVal}${field}`)
  }
  return lines.join('\n')
}

function mapToJavaType(ts: string): string {
  const map: Record<string, string> = { string: 'String', number: 'Integer', boolean: 'Boolean' }
  return map[ts] || 'Object'
}

function mapToPythonType(ts: string): string {
  const map: Record<string, string> = { string: 'str', number: 'int', boolean: 'bool' }
  return map[ts] || 'Any'
}

function parseJSON(input: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(input)
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      return parsed
    }
    return null
  } catch {
    return null
  }
}

export default function JSONConverterPage() {
  const { jsonConverter: jc, setJsonConverter } = useToolStore()
  const { input, lang, output, error, name } = jc
  const setJC = (partial: Partial<typeof jc>) => setJsonConverter(partial)
  const copy = useCopyToClipboard()

  const handleConvert = () => {
    setJC({ error: '' })
    const obj = parseJSON(input)
    if (!obj) {
      setJC({ error: 'Invalid JSON object. Please provide a valid JSON object (not an array).' })
      return
    }

    switch (lang) {
      case 'typescript':
        setJC({ output: generateTS(obj, name) })
        break
      case 'java':
        setJC({ output: generateJava(obj, name) })
        break
      case 'python':
        setJC({ output: generatePython(obj, name) })
        break
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Label htmlFor="name">Name:</Label>
          <input
            id="name"
            value={name}
            onChange={(e) => setJC({ name: e.target.value })}
            className="h-8 w-36 rounded-md border border-input bg-background px-2 font-mono text-xs outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <Select value={lang} onValueChange={(v) => setJC({ lang: v as OutputLang })}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="typescript">TypeScript Interface</SelectItem>
            <SelectItem value="java">Java POJO (Lombok)</SelectItem>
            <SelectItem value="python">Python Pydantic</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid flex-1 grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label>JSON Input</Label>
          <textarea
            value={input}
            onChange={(e) => setJC({ input: e.target.value })}
            placeholder='{\n  "id": "usr_123",\n  "email": "test@example.com",\n  "role": "admin"\n}'
            className="flex-1 resize-none rounded-md border border-input bg-background p-3 font-mono text-sm outline-none focus:ring-1 focus:ring-ring"
          />
          {error && <p className="text-xs text-destructive">{error}</p>}
          <Button onClick={handleConvert} className="gap-2 self-start">
            <ArrowRight className="h-4 w-4" />
            Convert
          </Button>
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
