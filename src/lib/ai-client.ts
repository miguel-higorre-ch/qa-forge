'use client'

import { CreateMLCEngine, type MLCEngine, type ChatCompletionMessageParam } from '@mlc-ai/web-llm'
import { useSettingsStore } from '@/store/settings-store'
import type { AIProvider } from '@/types/tools'

let engine: MLCEngine | null = null

function getStore() {
  return useSettingsStore.getState()
}

export async function initEngine(modelId: string) {
  const store = getStore()

  switch (store.provider) {
    case 'webllm':
      return initWebLLM(modelId)
    case 'ollama':
      return checkOllamaConnection()
    case 'lm-studio':
      return checkLmStudioConnection()
  }
}

async function initWebLLM(modelId: string) {
  const store = getStore()

  engine = await CreateMLCEngine(modelId, {
    initProgressCallback: (progress) => {
      store.setLoadingProgress(Math.round(progress.progress * 100))
      store.setLoadingStatus(progress.text || 'Loading...')
    },
  })

  store.setModelLoaded(true)
  store.setLoadingProgress(100)
  store.setLoadingStatus('Ready')
  return engine
}

export async function promptAI(systemPrompt: string, userMessage: string): Promise<string> {
  const store = getStore()

  switch (store.provider) {
    case 'webllm':
      return promptWebLLM(systemPrompt, userMessage)
    case 'ollama':
      return promptOllama(systemPrompt, userMessage)
    case 'lm-studio':
      return promptLmStudio(systemPrompt, userMessage)
  }
}

async function promptWebLLM(systemPrompt: string, userMessage: string): Promise<string> {
  if (!engine) throw new Error('WebLLM model not initialized. Please load a model first.')

  const messages: ChatCompletionMessageParam[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userMessage },
  ]

  const reply = await engine.chat.completions.create({ messages })
  return reply.choices[0]?.message?.content ?? ''
}

async function promptOllama(systemPrompt: string, userMessage: string): Promise<string> {
  const store = getStore()
  const baseUrl = store.ollamaUrl.replace(/\/+$/, '')

  const res = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: store.activeModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      stream: false,
    }),
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Ollama error (${res.status}): ${text || res.statusText}`)
  }

  const data = await res.json()
  return data.message?.content ?? ''
}

async function promptLmStudio(systemPrompt: string, userMessage: string): Promise<string> {
  const store = getStore()
  const baseUrl = store.lmStudioUrl.replace(/\/+$/, '')

  const res = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: store.activeModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.7,
      max_tokens: 2048,
    }),
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`LM Studio error (${res.status}): ${text || res.statusText}`)
  }

  const data = await res.json()
  return data.choices?.[0]?.message?.content ?? ''
}

async function checkOllamaConnection(): Promise<boolean> {
  const store = getStore()
  const baseUrl = store.ollamaUrl.replace(/\/+$/, '')

  const res = await fetch(`${baseUrl}/api/tags`, { method: 'GET' })
  if (!res.ok) throw new Error(`Ollama unreachable at ${baseUrl} (${res.status})`)

  const data = await res.json()
  const models: DiscoveredModel[] = (data.models || []).map((m: { name: string; size?: number }) => ({
    id: m.name.replace(/:latest$/, ''),
    name: m.name,
    provider: 'ollama' as const,
    size: m.size ? `${(m.size / 1e9).toFixed(1)}GB` : undefined,
  }))

  store.setDiscoveredModels(models)

  if (models.length > 0 && !models.find((m) => m.id === store.activeModel)) {
    store.setActiveModel(models[0].id)
  }

  store.setModelLoaded(true)
  store.setLoadingProgress(100)
  store.setLoadingStatus(`Connected · ${models.length} model(s)`)
  return true
}

async function checkLmStudioConnection(): Promise<boolean> {
  const store = getStore()
  const baseUrl = store.lmStudioUrl.replace(/\/+$/, '')

  const res = await fetch(`${baseUrl}/v1/models`, { method: 'GET' })
  if (!res.ok) throw new Error(`LM Studio unreachable at ${baseUrl} (${res.status})`)

  const data = await res.json()
  const models: DiscoveredModel[] = (data.data || []).map((m: { id: string; object?: string }) => ({
    id: m.id,
    name: m.id,
    provider: 'lm-studio' as const,
  }))

  store.setDiscoveredModels(models)

  if (models.length > 0 && !models.find((m) => m.id === store.activeModel)) {
    store.setActiveModel(models[0].id)
  }

  store.setModelLoaded(true)
  store.setLoadingProgress(100)
  store.setLoadingStatus(`Connected · ${models.length} model(s)`)
  return true
}

interface DiscoveredModel {
  id: string
  name: string
  provider: AIProvider
  size?: string
}

export async function discoverModels(provider: AIProvider, baseUrl: string): Promise<DiscoveredModel[]> {
  const cleanUrl = baseUrl.replace(/\/+$/, '')

  if (provider === 'ollama') {
    const res = await fetch(`${cleanUrl}/api/tags`)
    if (!res.ok) throw new Error(`Ollama unreachable (${res.status})`)
    const data = await res.json()
    return (data.models || []).map((m: { name: string; size?: number }) => ({
      id: m.name.replace(/:latest$/, ''),
      name: m.name,
      provider: 'ollama' as const,
      size: m.size ? `${(m.size / 1e9).toFixed(1)}GB` : undefined,
    }))
  }

  if (provider === 'lm-studio') {
    const res = await fetch(`${cleanUrl}/v1/models`)
    if (!res.ok) throw new Error(`LM Studio unreachable (${res.status})`)
    const data = await res.json()
    return (data.data || []).map((m: { id: string }) => ({
      id: m.id,
      name: m.id,
      provider: 'lm-studio' as const,
    }))
  }

  return []
}

export function getEngine() {
  return engine
}

export async function resetEngine() {
  engine = null
}
