import type { ToolId } from '@/types/tools'

const toolNames: Record<ToolId, string> = {
  'locator-sanitizer': 'Locator Sanitizer & Code Generator',
  'json-converter': 'JSON to Interface Converter',
  'cron-decoder': 'CI/CD Cron Decoder',
  'diff-engine': 'Semantic Payload Diff Engine',
  'jwt-decoder': 'JWT Decoder & Claims Inspector',
  'fuzz-generator': 'Boundary & Fuzz Data Generator',
  'html-locator': 'HTML to Resilient Locator (AI)',
  'gherkin-writer': 'Requirements to Gherkin (AI)',
  'scenario-brainstormer': 'AI Test Scenario Brainstormer',
  'log-masker': 'Log Masker & Anonymizer',
  'curl-converter': 'cURL to Automation Script',
}

const toolDescriptions: Record<ToolId, string> = {
  'locator-sanitizer': 'Clean up CSS/XPath locators and generate POM code',
  'json-converter': 'Convert JSON to TypeScript, Java POJOs, or Python Pydantic models',
  'cron-decoder': 'Decode, validate, and preview cron schedules',
  'diff-engine': 'Side-by-side visual diff for API response comparison',
  'jwt-decoder': 'Decode and inspect JWT tokens locally',
  'fuzz-generator': 'Generate edge-case test data with one click',
  'html-locator': 'AI-powered resilient locator recommendations',
  'gherkin-writer': 'Transform requirements into Gherkin feature files',
  'scenario-brainstormer': 'Generate exhaustive test scenario matrices',
  'log-masker': 'Strip PII from logs before sharing',
  'curl-converter': 'Convert cURL commands to automation code',
}

export const toolCategories = [
  {
    id: 'test-automation',
    name: 'Test Automation & Locator Engine',
    tools: [
      { id: 'locator-sanitizer' as ToolId, name: toolNames['locator-sanitizer'], description: toolDescriptions['locator-sanitizer'] },
      { id: 'json-converter' as ToolId, name: toolNames['json-converter'], description: toolDescriptions['json-converter'] },
      { id: 'cron-decoder' as ToolId, name: toolNames['cron-decoder'], description: toolDescriptions['cron-decoder'] },
    ],
  },
  {
    id: 'data-validation',
    name: 'Data Validation & Utility',
    tools: [
      { id: 'diff-engine' as ToolId, name: toolNames['diff-engine'], description: toolDescriptions['diff-engine'] },
      { id: 'jwt-decoder' as ToolId, name: toolNames['jwt-decoder'], description: toolDescriptions['jwt-decoder'] },
      { id: 'fuzz-generator' as ToolId, name: toolNames['fuzz-generator'], description: toolDescriptions['fuzz-generator'] },
    ],
  },
  {
    id: 'ai-sandbox',
    name: 'AI Testing Sandbox',
    tools: [
      { id: 'html-locator' as ToolId, name: toolNames['html-locator'], description: toolDescriptions['html-locator'] },
      { id: 'gherkin-writer' as ToolId, name: toolNames['gherkin-writer'], description: toolDescriptions['gherkin-writer'] },
      { id: 'scenario-brainstormer' as ToolId, name: toolNames['scenario-brainstormer'], description: toolDescriptions['scenario-brainstormer'] },
    ],
  },
  {
    id: 'operations',
    name: 'Operations & Observability',
    tools: [
      { id: 'log-masker' as ToolId, name: toolNames['log-masker'], description: toolDescriptions['log-masker'] },
      { id: 'curl-converter' as ToolId, name: toolNames['curl-converter'], description: toolDescriptions['curl-converter'] },
    ],
  },
] as const
