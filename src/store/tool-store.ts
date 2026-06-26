import { create } from 'zustand'

export type InputType = 'css' | 'xpath' | 'html'
export type TargetFramework = 'playwright-ts' | 'cypress-ts' | 'selenium-java' | 'selenium-python'
export type ForceMode = 'auto' | 'test-id' | 'accessibility'
export type OutputLang = 'typescript' | 'java' | 'python'
export type CronPlatform = 'unix' | 'github' | 'jenkins'
export type DiffMode = 'chars' | 'lines'
export type CurlLang = 'axios' | 'python' | 'restassured'

export interface ToolStore {
  locatorSanitizer: {
    input: string
    inputType: InputType
    framework: TargetFramework
    forceMode: ForceMode
    processed: boolean
  }
  jsonConverter: {
    input: string
    lang: OutputLang
    output: string
    error: string
    name: string
  }
  cronDecoder: {
    input: string
    platform: CronPlatform
  }
  diffEngine: {
    left: string
    right: string
    mode: DiffMode
  }
  jwtDecoder: {
    input: string
  }
  fuzzGenerator: {
    generated: string[]
  }
  htmlLocator: {
    html: string
    target: string
    output: string
    error: string
  }
  gherkinWriter: {
    input: string
    output: string
    error: string
  }
  scenarioBrainstormer: {
    input: string
    output: string
    error: string
  }
  logMasker: {
    input: string
    showOriginal: boolean
    ruleEnabled: Record<string, boolean>
  }
  curlConverter: {
    input: string
    lang: CurlLang
    error: string
  }
  setLocatorSanitizer: (partial: Partial<ToolStore['locatorSanitizer']>) => void
  setJsonConverter: (partial: Partial<ToolStore['jsonConverter']>) => void
  setCronDecoder: (partial: Partial<ToolStore['cronDecoder']>) => void
  setDiffEngine: (partial: Partial<ToolStore['diffEngine']>) => void
  setJwtDecoder: (partial: Partial<ToolStore['jwtDecoder']>) => void
  setFuzzGenerator: (partial: Partial<ToolStore['fuzzGenerator']>) => void
  setHtmlLocator: (partial: Partial<ToolStore['htmlLocator']>) => void
  setGherkinWriter: (partial: Partial<ToolStore['gherkinWriter']>) => void
  setScenarioBrainstormer: (partial: Partial<ToolStore['scenarioBrainstormer']>) => void
  setLogMasker: (partial: Partial<ToolStore['logMasker']>) => void
  setCurlConverter: (partial: Partial<ToolStore['curlConverter']>) => void
}

const DEFAULT_RULE_ENABLED: Record<string, boolean> = {
  email: true, ip: true, ipv6: true, creditcard: true,
  token: true, aws: true, ssn: true, phone: true,
}

export const useToolStore = create<ToolStore>((set) => ({
  locatorSanitizer: { input: '', inputType: 'css', framework: 'playwright-ts', forceMode: 'auto', processed: false },
  jsonConverter: { input: '', lang: 'typescript', output: '', error: '', name: 'ApiResponse' },
  cronDecoder: { input: '', platform: 'unix' },
  diffEngine: { left: '', right: '', mode: 'lines' },
  jwtDecoder: { input: '' },
  fuzzGenerator: { generated: [] },
  htmlLocator: { html: '', target: '', output: '', error: '' },
  gherkinWriter: { input: '', output: '', error: '' },
  scenarioBrainstormer: { input: '', output: '', error: '' },
  logMasker: { input: '', showOriginal: false, ruleEnabled: { ...DEFAULT_RULE_ENABLED } },
  curlConverter: { input: '', lang: 'axios', error: '' },

  setLocatorSanitizer: (partial) => set((s) => ({ locatorSanitizer: { ...s.locatorSanitizer, ...partial } })),
  setJsonConverter: (partial) => set((s) => ({ jsonConverter: { ...s.jsonConverter, ...partial } })),
  setCronDecoder: (partial) => set((s) => ({ cronDecoder: { ...s.cronDecoder, ...partial } })),
  setDiffEngine: (partial) => set((s) => ({ diffEngine: { ...s.diffEngine, ...partial } })),
  setJwtDecoder: (partial) => set((s) => ({ jwtDecoder: { ...s.jwtDecoder, ...partial } })),
  setFuzzGenerator: (partial) => set((s) => ({ fuzzGenerator: { ...s.fuzzGenerator, ...partial } })),
  setHtmlLocator: (partial) => set((s) => ({ htmlLocator: { ...s.htmlLocator, ...partial } })),
  setGherkinWriter: (partial) => set((s) => ({ gherkinWriter: { ...s.gherkinWriter, ...partial } })),
  setScenarioBrainstormer: (partial) => set((s) => ({ scenarioBrainstormer: { ...s.scenarioBrainstormer, ...partial } })),
  setLogMasker: (partial) => set((s) => ({ logMasker: { ...s.logMasker, ...partial } })),
  setCurlConverter: (partial) => set((s) => ({ curlConverter: { ...s.curlConverter, ...partial } })),
}))
