import type { ComponentType } from 'react'

export type ToolId =
  | 'locator-sanitizer'
  | 'json-converter'
  | 'cron-decoder'
  | 'diff-engine'
  | 'jwt-decoder'
  | 'fuzz-generator'
  | 'html-locator'
  | 'gherkin-writer'
  | 'scenario-brainstormer'
  | 'log-masker'
  | 'curl-converter'

export interface ToolDefinition {
  id: ToolId
  name: string
  description: string
  icon: string
  component: ComponentType
}

export interface ToolCategory {
  id: string
  name: string
  tools: ToolDefinition[]
}

export type Theme = 'dark' | 'light' | 'system'

export type AIProvider = 'webllm' | 'ollama' | 'lm-studio'

export interface AIConfig {
  provider: AIProvider
  model: string
}

export interface DiscoveredModel {
  id: string
  name: string
  provider: AIProvider
  size?: string
}
