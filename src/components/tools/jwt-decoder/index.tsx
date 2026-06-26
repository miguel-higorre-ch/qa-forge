'use client'

import { useMemo } from 'react'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Copy, AlertCircle } from 'lucide-react'
import { useToolStore } from '@/store/tool-store'

function base64UrlDecode(str: string): string {
  try {
    const base64 = str.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    return atob(padded)
  } catch {
    return ''
  }
}

function parseJWT(token: string): { header: string; payload: string; signature: string; error?: string } {
  const parts = token.trim().split('.')
  if (parts.length !== 3) {
    return { header: '{}', payload: '{}', signature: '', error: 'Invalid JWT format. Expected 3 dot-separated parts.' }
  }

  const [headerB64, payloadB64, signatureB64] = parts

  try {
    const header = base64UrlDecode(headerB64)
    const payload = base64UrlDecode(payloadB64)
    JSON.parse(header)
    JSON.parse(payload)
    return { header, payload, signature: signatureB64 }
  } catch {
    return { header: '{}', payload: '{}', signature: '', error: 'Failed to decode JWT parts.' }
  }
}

function formatJSON(str: string): string {
  try {
    return JSON.stringify(JSON.parse(str), null, 2)
  } catch {
    return str
  }
}

function getExpirationInfo(payload: string): { expired: boolean; remaining: string } | null {
  try {
    const data = JSON.parse(payload)
    if (!data.exp) return null

    const exp = data.exp * 1000
    const now = Date.now()
    const diff = exp - now

    if (diff <= 0) return { expired: true, remaining: 'Expired' }

    const days = Math.floor(diff / 86400000)
    const hours = Math.floor((diff % 86400000) / 3600000)
    const minutes = Math.floor((diff % 3600000) / 60000)

    const parts: string[] = []
    if (days > 0) parts.push(`${days}d`)
    if (hours > 0) parts.push(`${hours}h`)
    if (minutes > 0) parts.push(`${minutes}m`)
    if (parts.length === 0) parts.push('Less than 1m')

    return { expired: false, remaining: parts.join(' ') }
  } catch {
    return null
  }
}

export default function JWTDecoderPage() {
  const { jwtDecoder: jd, setJwtDecoder } = useToolStore()
  const { input } = jd
  const copy = useCopyToClipboard()

  const { header, payload, signature, error } = useMemo(() => parseJWT(input), [input])
  const formattedHeader = useMemo(() => formatJSON(header), [header])
  const formattedPayload = useMemo(() => formatJSON(payload), [payload])
  const expInfo = useMemo(() => getExpirationInfo(payload), [payload])

  const roles = useMemo(() => {
    try {
      const data = JSON.parse(payload)
      const roleFields = ['role', 'roles', 'permissions', 'scopes', 'groups']
      for (const field of roleFields) {
        if (data[field]) return data[field]
      }
      return null
    } catch {
      return null
    }
  }, [payload])

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <div className="flex flex-col gap-2">
        <Label>JWT Token</Label>
          <textarea
            value={input}
            onChange={(e) => setJwtDecoder({ input: e.target.value })}
          placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVNHK8GQ6K6dL9vM"
          className="h-20 resize-none rounded-md border border-input bg-background p-3 font-mono text-sm outline-none focus:ring-1 focus:ring-ring"
        />
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
          <AlertCircle className="h-3.5 w-3.5" />
          {error}
        </div>
      )}

      {!error && header !== '{}' && (
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label>Header</Label>
              <Button variant="ghost" size="sm" onClick={() => copy(formattedHeader, 'Header')}>
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
            <pre className="max-h-36 overflow-auto rounded-md border border-border bg-zinc-950 p-3 font-mono text-xs text-zinc-50">
              {formattedHeader}
            </pre>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label>Signature</Label>
              <Button variant="ghost" size="sm" onClick={() => copy(signature, 'Signature')}>
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="max-h-36 overflow-auto rounded-md border border-border bg-zinc-950 p-3 font-mono text-xs text-zinc-50 break-all">
              {signature || 'Waiting for token...'}
            </div>
          </div>
        </div>
      )}

      {!error && header !== '{}' && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label>Payload</Label>
            <Button variant="ghost" size="sm" onClick={() => copy(formattedPayload, 'Payload')}>
              <Copy className="h-3.5 w-3.5" />
            </Button>
          </div>

          {expInfo && (
            <div className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs ${
              expInfo.expired
                ? 'border-red-500/30 bg-red-500/10 text-red-400'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
            }`}>
              {expInfo.expired ? 'Token expired' : `Expires in ${expInfo.remaining}`}
            </div>
          )}

          {roles && (
            <div className="flex flex-wrap gap-1.5">
              {(Array.isArray(roles) ? roles : [roles]).map((r: string, i: number) => (
                <span key={i} className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                  {r}
                </span>
              ))}
            </div>
          )}

          <pre className="max-h-48 overflow-auto rounded-md border border-border bg-zinc-950 p-4 font-mono text-sm text-zinc-50">
            {formattedPayload}
          </pre>
        </div>
      )}
    </div>
  )
}
