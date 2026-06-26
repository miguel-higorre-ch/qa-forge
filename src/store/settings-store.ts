import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AIProvider, DiscoveredModel } from '@/types/tools'

const WEBLLM_DEFAULTS = [
  { id: 'Llama-3.1-8B-1M-Q4_K_M', name: 'Llama 3.1 8B (Q4)', size: '~4.5GB', provider: 'webllm' as AIProvider },
  { id: 'Phi-3.5-mini-instruct-q4f16_1-MLC', name: 'Phi-3.5 Mini (Q4)', size: '~2.2GB', provider: 'webllm' as AIProvider },
]

interface ModelState {
  provider: AIProvider
  modelLoaded: boolean
  loadingProgress: number
  loadingStatus: string
  activeModel: string
  ollamaUrl: string
  lmStudioUrl: string
  discoveredModels: DiscoveredModel[]
  setProvider: (p: AIProvider) => void
  setModelLoaded: (loaded: boolean) => void
  setLoadingProgress: (progress: number) => void
  setLoadingStatus: (status: string) => void
  setActiveModel: (model: string) => void
  setOllamaUrl: (url: string) => void
  setLmStudioUrl: (url: string) => void
  setDiscoveredModels: (models: DiscoveredModel[]) => void
  reset: () => void
}

const initialState = {
  provider: 'webllm' as AIProvider,
  modelLoaded: false,
  loadingProgress: 0,
  loadingStatus: '',
  activeModel: 'Llama-3.1-8B-1M-Q4_K_M',
  ollamaUrl: 'http://localhost:11434',
  lmStudioUrl: 'http://localhost:1234',
  discoveredModels: [],
}

export const useSettingsStore = create<ModelState>()(
  persist(
    (set) => ({
      ...initialState,
      setProvider: (provider) => set({ provider, modelLoaded: false, loadingProgress: 0, loadingStatus: '' }),
      setModelLoaded: (loaded) => set({ modelLoaded: loaded }),
      setLoadingProgress: (progress) => set({ loadingProgress: progress }),
      setLoadingStatus: (status) => set({ loadingStatus: status }),
      setActiveModel: (model) => set({ activeModel: model }),
      setOllamaUrl: (url) => set({ ollamaUrl: url }),
      setLmStudioUrl: (url) => set({ lmStudioUrl: url }),
      setDiscoveredModels: (models) => set({ discoveredModels: models }),
      reset: () => set(initialState),
    }),
    {
      name: 'qa-forge-settings',
      partialize: (state) => ({
        provider: state.provider,
        activeModel: state.activeModel,
        ollamaUrl: state.ollamaUrl,
        lmStudioUrl: state.lmStudioUrl,
      }),
    }
  )
)

export { WEBLLM_DEFAULTS }
