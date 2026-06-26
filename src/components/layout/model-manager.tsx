'use client'

import { useEffect, useState } from 'react'
import { useUIStore } from '@/store/ui-store'
import { useSettingsStore, WEBLLM_DEFAULTS } from '@/store/settings-store'
import { initEngine, resetEngine, discoverModels } from '@/lib/ai-client'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Brain, Loader2, Trash2, Wifi, WifiOff, RefreshCw, Server, Search } from 'lucide-react'
import type { AIProvider, DiscoveredModel } from '@/types/tools'

const PROVIDER_INFO: Record<AIProvider, { name: string; description: string; defaultUrl: string }> = {
  'webllm': { name: 'WebLLM', description: 'In-browser model via WebGPU', defaultUrl: '' },
  'ollama': { name: 'Ollama', description: 'Local Ollama server', defaultUrl: 'http://localhost:11434' },
  'lm-studio': { name: 'LM Studio', description: 'Local LM Studio server', defaultUrl: 'http://localhost:1234' },
}

function normalizeModelId(raw: string): string {
  return raw
    .replace(/:latest$/, '')
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/-+/g, '-')
}

function isLocalDeploymentShape(modelId: string): boolean {
  return (
    modelId.includes(':') ||
    modelId.includes('/') ||
    /^[a-z]+[\d.]*:[a-z0-9.-]+$/i.test(modelId) ||
    /[A-Z].*\d+(\.\d+)?/.test(modelId)
  )
}

export function ModelManager() {
  const { modelManagerOpen, setModelManagerOpen } = useUIStore()
  const store = useSettingsStore()
  const [customUrl, setCustomUrl] = useState('')
  const [discovering, setDiscovering] = useState(false)
  const [discoveryError, setDiscoveryError] = useState('')
  const [connecting, setConnecting] = useState(false)

  const {
    provider,
    modelLoaded,
    loadingProgress,
    loadingStatus,
    activeModel,
    discoveredModels,
    setProvider,
    setActiveModel,
    setModelLoaded,
    setLoadingProgress,
    setLoadingStatus,
    setOllamaUrl,
    setLmStudioUrl,
    setDiscoveredModels,
  } = store

  const isDownloading = loadingProgress > 0 && loadingProgress < 100 && provider === 'webllm'
  const isLocalProvider = provider === 'ollama' || provider === 'lm-studio'

  useEffect(() => {
    if (provider === 'ollama') setCustomUrl(store.ollamaUrl)
    else if (provider === 'lm-studio') setCustomUrl(store.lmStudioUrl)
    else setCustomUrl('')
  }, [provider, store.ollamaUrl, store.lmStudioUrl])

  const currentModels: DiscoveredModel[] = provider === 'webllm'
    ? WEBLLM_DEFAULTS
    : discoveredModels

  const handleDiscover = async (): Promise<boolean> => {
    if (!isLocalProvider) return false
    setDiscovering(true)
    setDiscoveryError('')
    setLoadingStatus('Discovering...')

    try {
      const models = await discoverModels(provider, customUrl)

      if (models.length === 0) {
        setDiscoveryError('No models found on the server.')
        setLoadingStatus('No models found')
        return false
      }

      setDiscoveredModels(models)

      if (provider === 'ollama') setOllamaUrl(customUrl)
      if (provider === 'lm-studio') setLmStudioUrl(customUrl)

      if (!models.find((m) => m.id === activeModel)) {
        setActiveModel(models[0].id)
      }

      setLoadingStatus(`Found ${models.length} model(s)`)
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Connection failed'
      setDiscoveryError(msg)
      setLoadingStatus('Discovery failed')
      return false
    } finally {
      setDiscovering(false)
    }
  }

  const handleLoadModel = async () => {
    if (!activeModel) return

    if (isLocalProvider) {
      setConnecting(true)
      setLoadingProgress(0)
      setLoadingStatus('Connecting...')
      setDiscoveryError('')

      const ok = await handleDiscover()
      if (ok) {
        setModelLoaded(true)
        setLoadingProgress(100)
        setLoadingStatus('Connected')
      }
      setConnecting(false)
      return
    }

    try {
      setLoadingProgress(0)
      setLoadingStatus('Initializing...')
      await initEngine(activeModel)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error'
      setLoadingStatus(`Failed: ${msg}`)
      console.error(err)
    }
  }

  const handleUnloadModel = async () => {
    await resetEngine()
    setModelLoaded(false)
    setLoadingProgress(0)
    setLoadingStatus('')
    setDiscoveredModels([])
  }

  const canLoad = activeModel && !isDownloading && !connecting

  return (
    <Dialog open={modelManagerOpen} onOpenChange={setModelManagerOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            AI Model Manager
          </DialogTitle>
          <DialogDescription>
            Configure local LLM providers. All processing stays on your machine.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={provider} onValueChange={(v) => setProvider(v as AIProvider)}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="webllm">WebLLM</TabsTrigger>
            <TabsTrigger value="ollama">Ollama</TabsTrigger>
            <TabsTrigger value="lm-studio">LM Studio</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="space-y-4 py-2">
          {isLocalProvider && (
            <div className="space-y-2">
              <Label>Server URL</Label>
              <div className="flex gap-2">
                <Input
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder={PROVIDER_INFO[provider].defaultUrl}
                  className="font-mono text-xs"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleDiscover}
                  disabled={discovering}
                  title="Discover models"
                >
                  {discovering ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                </Button>
              </div>
              {discoveryError && (
                <div className="flex items-center gap-1.5 rounded-md border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-400">
                  <WifiOff className="h-3.5 w-3.5 flex-shrink-0" />
                  {discoveryError}
                </div>
              )}
              {!discoveryError && currentModels.length > 0 && (
                <div className="flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs text-emerald-400">
                  <Wifi className="h-3.5 w-3.5 flex-shrink-0" />
                  Connected · {currentModels.length} model(s) available
                </div>
              )}
            </div>
          )}

          {provider === 'webllm' && (
            <div className="rounded-md border border-border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
              WebLLM runs models directly in your browser via WebGPU. Models are downloaded once and cached.
            </div>
          )}

          <div className="space-y-2">
            <Label>Model</Label>
            <Select value={activeModel} onValueChange={(v) => v && setActiveModel(v)} disabled={isDownloading || connecting}>
              <SelectTrigger>
                <SelectValue placeholder={discovering ? 'Discovering...' : 'Select a model'} />
              </SelectTrigger>
              <SelectContent>
                {currentModels.length === 0 && !isLocalProvider && (
                  <SelectItem value="_none" disabled>
                    No models available
                  </SelectItem>
                )}
                {currentModels.length === 0 && isLocalProvider && (
                  <SelectItem value="_discover" disabled>
                    Click search to discover models
                  </SelectItem>
                )}
                {currentModels.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    <span className="flex items-center gap-2">
                      <span>{m.name}</span>
                      {m.size && <span className="text-muted-foreground">({m.size})</span>}
                    </span>
                  </SelectItem>
                ))}
                {isLocalProvider && activeModel && !currentModels.find((m) => m.id === activeModel) && (
                  <SelectItem value={activeModel}>
                    {activeModel} <span className="text-muted-foreground">(custom)</span>
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
            {isLocalProvider && activeModel && isLocalDeploymentShape(activeModel) && (
              <div className="flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[10px] text-amber-400">
                <Server className="h-3 w-3 flex-shrink-0" />
                Local model shape detected — bypassing registry validation
              </div>
            )}
          </div>

          {(isDownloading || (isLocalProvider && connecting)) && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {loadingStatus}
                </span>
                <span>{loadingProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${Math.max(loadingProgress, 5)}%` }}
                />
              </div>
            </div>
          )}

          {modelLoaded && !isDownloading && !connecting && (
            <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
              <div className="flex items-center gap-1.5">
                <Wifi className="h-3.5 w-3.5" />
                {provider === 'webllm' ? 'Model loaded and ready' : `Connected to ${PROVIDER_INFO[provider].name}`}
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-emerald-400/70">{activeModel}</div>
            </div>
          )}

          <div className="flex gap-2">
            {!modelLoaded ? (
              <Button onClick={handleLoadModel} disabled={!canLoad} className="flex-1 gap-2">
                {isLocalProvider && connecting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Connecting...
                  </>
                ) : isLocalProvider ? (
                  <>
                    <Wifi className="h-4 w-4" />
                    Connect
                  </>
                ) : (
                  <>
                    <Brain className="h-4 w-4" />
                    {isDownloading ? 'Downloading...' : 'Load Model'}
                  </>
                )}
              </Button>
            ) : (
              <Button variant="destructive" onClick={handleUnloadModel} className="flex-1 gap-2">
                <Trash2 className="h-4 w-4" />
                {isLocalProvider ? 'Disconnect' : 'Unload Model'}
              </Button>
            )}
            {isLocalProvider && modelLoaded && (
              <Button variant="outline" size="icon" onClick={handleDiscover} disabled={discovering} title="Refresh models">
                <RefreshCw className={`h-4 w-4 ${discovering ? 'animate-spin' : ''}`} />
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
