'use client'

import { useMemo, useState } from 'react'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  Copy,
  Wand2,
  Hash,
  Accessibility,
  FileJson,
  Type,
  Code2,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Layers,
} from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToolStore, type InputType, type TargetFramework, type ForceMode } from '@/store/tool-store'

interface ParsedElement {
  tag: string
  attrs: Record<string, string>
  text: string
  children: ParsedElement[]
}

interface LocatorStrategy {
  priority: 1 | 2 | 3 | 4 | 5
  label: string
  selector: string
  code: string
  explanation: string
  brittle: boolean
}

interface ChainableSegment {
  strategy: LocatorStrategy
  context: string
}

interface AnalysisResult {
  strategies: LocatorStrategy[]
  chainSegments: ChainableSegment[]
  chainCode: string
  hasChain: boolean
  selectedCode: string
}

const PRIORITY_LABELS: Record<number, { name: string; color: string; icon: typeof Hash }> = {
  1: { name: 'Custom Test Attribute', color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10', icon: Hash },
  2: { name: 'Accessibility / User-Facing', color: 'text-sky-400 border-sky-500/30 bg-sky-500/10', icon: Accessibility },
  3: { name: 'Standard DOM Attribute', color: 'text-violet-400 border-violet-500/30 bg-violet-500/10', icon: FileJson },
  4: { name: 'Clean CSS Selector', color: 'text-amber-400 border-amber-500/30 bg-amber-500/10', icon: Type },
  5: { name: 'XPath / Absolute (Last Resort)', color: 'text-red-400 border-red-500/30 bg-red-500/10', icon: AlertTriangle },
}

function parseHTML(input: string): ParsedElement | null {
  const tagMatch = input.match(/<\s*(\w+)([^>]*?)(?:\/)?>/)
  if (!tagMatch) return null

  const tag = tagMatch[1]
  const attrsStr = tagMatch[2]
  const attrs: Record<string, string> = {}

  const attrRegex = /(\w[\w-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S+))/g
  let m
  while ((m = attrRegex.exec(attrsStr)) !== null) {
    attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? ''
  }

  let text = ''
  let children: ParsedElement[] = []

  const closingTag = new RegExp(`<\\/${tag}\\s*>`, 'i')
  const closeMatch = closingTag.exec(input.slice(tagMatch[0].length))
  if (closeMatch) {
    const inner = input.slice(tagMatch[0].length, tagMatch[0].length + closeMatch.index)
    const childMatch = inner.match(/<\s*(\w+)/)
    if (childMatch) {
      const childParse = parseHTML(inner.trim())
      if (childParse) children = [childParse]
    } else {
      text = inner.trim()
    }
  } else {
    const selfClosing = input.trimEnd().endsWith('/>')
    if (!selfClosing) {
      const textEnd = input.indexOf('<', tagMatch[0].length)
      if (textEnd > 0) {
        text = input.slice(tagMatch[0].length, textEnd).trim()
      }
    }
  }

  return { tag, attrs, text, children }
}

function extractElementInfo(input: string, inputType: InputType): { element: ParsedElement | null; rawSelector: string } {
  if (inputType === 'html') {
    const element = parseHTML(input)
    return { element, rawSelector: input }
  }

  if (inputType === 'css') {
    const tagMatch = input.match(/^(\w+)/)
    const idMatch = input.match(/#([\w-]+)/)
    const classMatch = input.match(/\.([\w-]+)/g)
    const attrMatches = [...input.matchAll(/\[(\w[\w-]*)(?:=["']([^"']*)["'])?\]/g)]

    const attrs: Record<string, string> = {}
    for (const a of attrMatches) {
      attrs[a[1].toLowerCase()] = a[2] ?? ''
    }
    if (idMatch) attrs.id = idMatch[1]
    if (classMatch) attrs.class = classMatch.map((c) => c.slice(1)).join(' ')
    if (input.includes('nth-child') || input.includes('nth-of-type')) attrs['_positional'] = 'true'

    const element: ParsedElement = {
      tag: tagMatch?.[1] ?? '*',
      attrs,
      text: '',
      children: [],
    }
    return { element, rawSelector: input }
  }

  const attrs: Record<string, string> = {}
  if (input.includes('nth-child') || input.includes('[1]') || input.includes('[2]')) attrs['_positional'] = 'true'

  const element: ParsedElement = {
    tag: '*',
    attrs,
    text: '',
    children: [],
  }
  return { element, rawSelector: input }
}

function hasBrittleIndicators(input: string, inputType: InputType): boolean {
  if (inputType === 'xpath') return true
  if (/:nth-(child|of-type)/.test(input)) return true
  if (/\[\d+\]/.test(input)) return true
  if (/html\/body/.test(input)) return true
  return false
}

function getTestIdStrategies(element: ParsedElement, framework: TargetFramework, force: ForceMode): LocatorStrategy | null {
  const testIdAttrs = ['data-testid', 'data-qa', 'data-cy']
  for (const attr of testIdAttrs) {
    const val = element.attrs[attr]
    if (val) {
      const code = generateCodeForStrategy('test-id', val, framework)
      return {
        priority: 1,
        label: `[data-${attr.split('-').pop()}="${val}"]`,
        selector: `[${attr}="${val}"]`,
        code,
        explanation: `Matched custom test attribute '${attr}' with value '${val}'`,
        brittle: false,
      }
    }
  }

  const id = element.attrs['id']
  if (id) {
    const code = generateCodeForStrategy('id', id, framework)
    return {
      priority: 1,
      label: `#${id}`,
      selector: `#${id}`,
      code,
      explanation: `Matched unique ID '${id}'`,
      brittle: false,
    }
  }

  return null
}

function getAccessibilityStrategies(element: ParsedElement, framework: TargetFramework, force: ForceMode): LocatorStrategy | null {
  const role = element.attrs['role']
  const ariaLabel = element.attrs['aria-label'] || element.attrs['aria-labelledby']
  const placeholder = element.attrs['placeholder']
  const text = element.text

  if (role) {
    const name = ariaLabel || text || ''
    const code = generateCodeForStrategy('role', `${role}${name ? `|${name}` : ''}`, framework)
    return {
      priority: 2,
      label: `role=${role}${name ? ` name="${name}"` : ''}`,
      selector: `[role="${role}"]`,
      code,
      explanation: ariaLabel
        ? `Matched ARIA role '${role}' with label '${ariaLabel}'`
        : text
          ? `Matched ARIA role '${role}' with visible text '${text}'`
          : `Matched ARIA role '${role}'`,
      brittle: false,
    }
  }

  if (placeholder) {
    const code = generateCodeForStrategy('placeholder', placeholder, framework)
    return {
      priority: 2,
      label: `placeholder="${placeholder}"`,
      selector: `[placeholder="${placeholder}"]`,
      code,
      explanation: `Matched placeholder text '${placeholder}'`,
      brittle: false,
    }
  }

  if (text) {
    const code = generateCodeForStrategy('text', text, framework)
    return {
      priority: 2,
      label: `text="${text}"`,
      selector: `text="${text}"`,
      code,
      explanation: `Matched visible text content '${text}'`,
      brittle: false,
    }
  }

  return null
}

function getDomAttributeStrategies(element: ParsedElement, framework: TargetFramework, force: ForceMode): LocatorStrategy | null {
  const domAttrs = ['name', 'type', 'value', 'alt', 'title', 'href']
  for (const attr of domAttrs) {
    const val = element.attrs[attr]
    if (val) {
      const code = generateCodeForStrategy('dom-attr', `${attr}=${val}`, framework)
      return {
        priority: 3,
        label: `[${attr}="${val}"]`,
        selector: `[${attr}="${val}"]`,
        code,
        explanation: `Matched DOM attribute '${attr}' with value '${val}'`,
        brittle: false,
      }
    }
  }
  return null
}

function getCSSSelectorStrategies(element: ParsedElement, framework: TargetFramework, force: ForceMode): LocatorStrategy | null {
  const classVal = element.attrs['class']
  if (classVal) {
    const classes = classVal.split(/\s+/).filter(Boolean)
    const clean = classes.filter((c) => !c.startsWith('ng-') && !c.startsWith('_') && !/^[a-z]{1,3}$/i.test(c))
    if (clean.length > 0) {
      const sel = clean.slice(0, 2).map((c) => `.${c}`).join('')
      const selector = `${element.tag === '*' ? '' : element.tag}${sel}`
      const code = generateCodeForStrategy('css', selector, framework)
      return {
        priority: 4,
        label: selector,
        selector,
        code,
        explanation: `Derived from class name(s) '${clean.slice(0, 2).join(', ')}'`,
        brittle: false,
      }
    }
  }

  if (element.tag && element.tag !== '*') {
    const code = generateCodeForStrategy('css', element.tag, framework)
    return {
      priority: 4,
      label: element.tag,
      selector: element.tag,
      code,
      explanation: `Using element tag '${element.tag}'`,
      brittle: false,
    }
  }

  return null
}

function getXPathStrategy(element: ParsedElement, input: string, framework: TargetFramework): LocatorStrategy | null {
  const xpath = element.attrs['_positional']
    ? input
    : generateXPath(element)

  const code = generateCodeForStrategy('xpath', xpath, framework)
  return {
    priority: 5,
    label: xpath,
    selector: xpath,
    code,
    explanation: 'Absolute DOM path — breaks on layout changes',
    brittle: true,
  }
}

function generateXPath(element: ParsedElement): string {
  if (element.attrs['id']) return `//*[@id="${element.attrs['id']}"]`
  if (element.attrs['data-testid']) return `//*[@data-testid="${element.attrs['data-testid']}"]`
  if (element.attrs['class']) {
    const firstClass = element.attrs['class'].split(/\s+/)[0]
    return `//${element.tag}[contains(@class, '${firstClass}')]`
  }
  return `//${element.tag}`
}

function generateCodeForStrategy(type: string, value: string, framework: TargetFramework): string {
  switch (framework) {
    case 'playwright-ts': {
      switch (type) {
        case 'test-id':
          return `page.getByTestId('${value}')`
        case 'id':
          return `page.locator('#${value}')`
        case 'role': {
          const [role, ...nameParts] = value.split('|')
          const name = nameParts.join('|')
          return name ? `page.getByRole('${role}', { name: '${name}' })` : `page.getByRole('${role}')`
        }
        case 'placeholder':
          return `page.getByPlaceholder('${value}')`
        case 'text':
          return `page.getByText('${value}', { exact: true })`
        case 'dom-attr': {
          const [attr, val] = value.split('=')
          return `page.locator('[${attr}="${val}"]')`
        }
        case 'css':
          return `page.locator('${value}')`
        case 'xpath':
          return `page.locator('xpath=${value}')`
        default:
          return `page.locator('${value}')`
      }
    }

    case 'cypress-ts': {
      switch (type) {
        case 'test-id':
          return `cy.get('[data-testid="${value}"]')`
        case 'id':
          return `cy.get('#${value}')`
        case 'role': {
          const [role, ...nameParts] = value.split('|')
          const name = nameParts.join('|')
          return name
            ? `cy.get('[role="${role}"]').filter(':contains("${name}")')`
            : `cy.get('[role="${role}"]')`
        }
        case 'placeholder':
          return `cy.get('[placeholder="${value}"]')`
        case 'text':
          return `cy.contains('${value}')`
        case 'dom-attr': {
          const [attr, val] = value.split('=')
          return `cy.get('[${attr}="${val}"]')`
        }
        case 'css':
          return `cy.get('${value}')`
        case 'xpath':
          return `cy.xpath('${value}')`
        default:
          return `cy.get('${value}')`
      }
    }

    case 'selenium-java': {
      switch (type) {
        case 'test-id':
          return `driver.findElement(By.cssSelector("[data-testid=\"${value}\"]"))`
        case 'id':
          return `driver.findElement(By.id("${value}"))`
        case 'role': {
          const [role, ...nameParts] = value.split('|')
          const name = nameParts.join('|')
          return name
            ? `driver.findElement(By.xpath("//*[@role='${role}' and contains(text(), '${name}')]"))`
            : `driver.findElement(By.xpath("//*[@role='${role}']"))`
        }
        case 'placeholder':
          return `driver.findElement(By.xpath("//*[@placeholder='${value}']"))`
        case 'text':
          return `driver.findElement(By.xpath("//*[text()='${value}']"))`
        case 'dom-attr': {
          const [attr, val] = value.split('=')
          return `driver.findElement(By.xpath("//*[@${attr}='${val}']"))`
        }
        case 'css':
          return `driver.findElement(By.cssSelector("${value}"))`
        case 'xpath':
          return `driver.findElement(By.xpath("${value}"))`
        default:
          return `driver.findElement(By.cssSelector("${value}"))`
      }
    }

    case 'selenium-python': {
      switch (type) {
        case 'test-id':
          return `driver.find_element(By.CSS_SELECTOR, "[data-testid=\"${value}\"]")`
        case 'id':
          return `driver.find_element(By.ID, "${value}")`
        case 'role': {
          const [role, ...nameParts] = value.split('|')
          const name = nameParts.join('|')
          return name
            ? `driver.find_element(By.XPATH, f"//*[@role='${role}' and contains(text(), '${name}')]")`
            : `driver.find_element(By.XPATH, "//*[@role='${role}']")`
        }
        case 'placeholder':
          return `driver.find_element(By.XPATH, "//*[@placeholder='${value}']")`
        case 'text':
          return `driver.find_element(By.XPATH, "//*[text()='${value}']")`
        case 'dom-attr': {
          const [attr, val] = value.split('=')
          return `driver.find_element(By.XPATH, "//*[@${attr}='${val}']")`
        }
        case 'css':
          return `driver.find_element(By.CSS_SELECTOR, "${value}")`
        case 'xpath':
          return `driver.find_element(By.XPATH, "${value}")`
        default:
          return `driver.find_element(By.CSS_SELECTOR, "${value}")`
      }
    }
  }
}

function generateChainedCode(segments: ChainableSegment[], framework: TargetFramework): string {
  if (segments.length < 2) return segments[0]?.strategy.code ?? ''

  const parent = segments[0]
  const child = segments[1]

  switch (framework) {
    case 'playwright-ts':
      return `${parent.strategy.code}.locator('${child.strategy.selector}')`
    case 'cypress-ts':
      return `${parent.strategy.code}.find('${child.strategy.selector}')`
    case 'selenium-java':
      return `new ByChained(\n  By.cssSelector("${parent.strategy.selector}"),\n  By.cssSelector("${child.strategy.selector}")\n)`
    case 'selenium-python':
      return `# Chained parent->child\nparent = ${parent.strategy.code}\nchild = parent.find_element(By.CSS_SELECTOR, "${child.strategy.selector}")`
  }
}

function generateMultiLevelCode(strategies: LocatorStrategy[], framework: TargetFramework, force: ForceMode): string {
  const candidates = strategies.filter((s) => s.priority <= 4)
  if (candidates.length === 0) return strategies[0]?.code ?? ''

  if (force === 'test-id') {
    const testId = candidates.find((s) => s.priority === 1)
    if (testId) return testId.code
  }
  if (force === 'accessibility') {
    const a11y = candidates.find((s) => s.priority === 2)
    if (a11y) return a11y.code
  }

  return candidates[0].code
}

function splitCSSChain(input: string): string[] {
  const segments: string[] = []
  let current = ''
  let depth = 0

  for (const ch of input) {
    if (ch === '[') depth++
    if (ch === ']') depth--
    if (depth === 0 && (ch === '>' || (ch === ' ' && current.trim().length > 0 && !current.endsWith(' ')))) {
      const trimmed = current.trim()
      if (trimmed) segments.push(trimmed)
      current = ch === '>' ? '' : ''
      if (ch === ' ') continue
    } else {
      current += ch
    }
  }
  const trimmed = current.trim()
  if (trimmed) segments.push(trimmed)
  return segments
}

function analyzeInput(
  input: string,
  inputType: InputType,
  framework: TargetFramework,
  force: ForceMode
): AnalysisResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { strategies: [], chainSegments: [], chainCode: '', hasChain: false, selectedCode: '' }
  }

  const { element, rawSelector } = extractElementInfo(trimmed, inputType)
  if (!element) {
    return { strategies: [], chainSegments: [], chainCode: '', hasChain: false, selectedCode: '' }
  }

  const allStrategies: LocatorStrategy[] = []

  const testId = getTestIdStrategies(element, framework, force)
  if (testId) allStrategies.push(testId)

  const a11y = getAccessibilityStrategies(element, framework, force)
  if (a11y) allStrategies.push(a11y)

  const domAttr = getDomAttributeStrategies(element, framework, force)
  if (domAttr) allStrategies.push(domAttr)

  const cssSel = getCSSSelectorStrategies(element, framework, force)
  if (cssSel) allStrategies.push(cssSel)

  if (inputType === 'xpath' || hasBrittleIndicators(trimmed, inputType) || allStrategies.length === 0) {
    const xpath = getXPathStrategy(element, trimmed, framework)
    if (xpath) allStrategies.push(xpath)
  }

  // Chaining: check if CSS input has multiple segments
  let chainSegments: ChainableSegment[] = []
  let chainCode = ''
  let hasChain = false

  if (inputType === 'css') {
    const segments = splitCSSChain(trimmed)
    if (segments.length > 1) {
      hasChain = true
      chainSegments = segments.map((seg, i) => {
        const { element: segEl } = extractElementInfo(seg, 'css')
        const fakeEl = segEl ?? { tag: '*', attrs: {}, text: '', children: [] }
        const segStrategies: LocatorStrategy[] = []

        const tid = getTestIdStrategies(fakeEl, framework, 'auto')
        if (tid) segStrategies.push(tid)
        const a = getAccessibilityStrategies(fakeEl, framework, 'auto')
        if (a) segStrategies.push(a)
        const d = getDomAttributeStrategies(fakeEl, framework, 'auto')
        if (d) segStrategies.push(d)
        const c = getCSSSelectorStrategies(fakeEl, framework, 'auto')
        if (c) segStrategies.push(c)

        const best = segStrategies[0] ?? {
          priority: 4,
          label: seg,
          selector: seg,
          code: generateCodeForStrategy('css', seg, framework),
          explanation: 'Direct segment selector',
          brittle: false,
        }

        return { strategy: best, context: seg }
      })
      chainCode = generateChainedCode(chainSegments, framework)
    }
  }

  // HTML chaining (parent > child)
  if (inputType === 'html' && element.children.length > 0) {
    hasChain = true
    const parentStrat = allStrategies[0] ?? {
      priority: 4,
      label: element.tag,
      selector: element.tag,
      code: generateCodeForStrategy('css', element.tag, framework),
      explanation: 'Parent element',
      brittle: false,
    }
    const child = element.children[0]
    const childStrat: LocatorStrategy = {
      priority: 4,
      label: child.tag,
      selector: child.tag,
      code: generateCodeForStrategy('css', child.tag, framework),
      explanation: `Child element '${child.tag}'`,
      brittle: false,
    }
    chainSegments = [
      { strategy: parentStrat, context: element.tag },
      { strategy: childStrat, context: child.tag },
    ]
    chainCode = generateChainedCode(chainSegments, framework)
  }

  const selectedCode = hasChain
    ? chainCode
    : generateMultiLevelCode(allStrategies, framework, force)

  return {
    strategies: allStrategies,
    chainSegments,
    chainCode,
    hasChain,
    selectedCode,
  }
}

function PriorityBadge({ priority }: { priority: number }) {
  const info = PRIORITY_LABELS[priority]
  if (!info) return null
  const Icon = info.icon
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium ${info.color}`}>
      <Icon className="h-3 w-3" />
      P{priority}: {info.name}
    </span>
  )
}

function StrategyBreakdownTree({ strategies, result }: { strategies: LocatorStrategy[]; result: AnalysisResult }) {
  const [expanded, setExpanded] = useState(true)

  if (strategies.length === 0) return null

  return (
    <div className="rounded-md border border-border bg-muted/20">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center gap-2 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        Strategy Breakdown ({strategies.length} found)
      </button>

      {expanded && (
        <div className="border-t border-border px-3 py-2 space-y-2">
          {result.hasChain && result.chainSegments.length > 0 && (
            <div className="mb-3 rounded-md border border-violet-500/20 bg-violet-500/5 p-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-violet-400 mb-1.5">
                <Layers className="h-3.5 w-3.5" />
                Multi-Level Chaining Detected
              </div>
              {result.chainSegments.map((seg, i) => (
                <div key={i} className="flex items-center gap-2 pl-4 py-0.5">
                  <span className="text-[10px] text-muted-foreground font-mono">{seg.context}</span>
                  <span className="text-[10px] text-muted-foreground">&rarr;</span>
                  <PriorityBadge priority={seg.strategy.priority} />
                </div>
              ))}
            </div>
          )}

          {strategies.map((s, i) => (
            <div key={i} className="flex items-start gap-2 rounded-md border border-border/50 bg-background p-2">
              <div className="flex flex-col gap-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <PriorityBadge priority={s.priority} />
                  {s.brittle && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/10 px-1.5 py-0.5 text-[10px] font-medium text-red-400">
                      <AlertTriangle className="h-3 w-3" />
                      Brittle Selector / Last Resort
                    </span>
                  )}
                </div>
                <code className="text-xs font-mono text-foreground break-all">{s.selector}</code>
                <span className="text-[10px] text-muted-foreground">{s.explanation}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function LocatorSanitizerPage() {
  const { locatorSanitizer: ls, setLocatorSanitizer } = useToolStore()
  const { input, inputType, framework, forceMode, processed } = ls
  const copy = useCopyToClipboard()

  const setLS = (partial: Partial<typeof ls>) => setLocatorSanitizer(partial)

  const result = useMemo(
    () => analyzeInput(input, inputType, framework, forceMode),
    [input, inputType, framework, forceMode]
  )

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      {/* Controls */}
      <div className="flex items-center gap-4 flex-wrap">
        <Tabs value={inputType} onValueChange={(v) => setLS({ inputType: v as InputType, processed: false })}>
          <TabsList>
            <TabsTrigger value="css">CSS</TabsTrigger>
            <TabsTrigger value="xpath">XPath</TabsTrigger>
            <TabsTrigger value="html">HTML</TabsTrigger>
          </TabsList>
        </Tabs>
        <Select value={framework} onValueChange={(v) => setLS({ framework: v as TargetFramework })}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="playwright-ts">Playwright (TS)</SelectItem>
            <SelectItem value="cypress-ts">Cypress (TS)</SelectItem>
            <SelectItem value="selenium-java">Selenium (Java)</SelectItem>
            <SelectItem value="selenium-python">Selenium (Python)</SelectItem>
          </SelectContent>
        </Select>
        <Select value={forceMode} onValueChange={(v) => setLS({ forceMode: v as ForceMode })}>
          <SelectTrigger className="w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">Auto (Best Available)</SelectItem>
            <SelectItem value="test-id">Force Test IDs</SelectItem>
            <SelectItem value="accessibility">Force Accessibility Locators</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Input / Output + Strategy Tree */}
      <div className="grid flex-1 grid-cols-2 gap-4 min-h-0">
        {/* Left: Input */}
        <div className="flex flex-col gap-2">
          <Label>Input</Label>
          <textarea
            value={input}
            onChange={(e) => setLS({ input: e.target.value, processed: false })}
            placeholder={
              inputType === 'css'
                ? 'header > nav .btn-primary'
                : inputType === 'xpath'
                  ? '/html/body/div[2]/div[3]/button'
                  : '<button data-testid="submit" class="btn primary" role="button">Submit</button>'
            }
            className="flex-1 resize-none rounded-md border border-input bg-background p-3 font-mono text-sm outline-none focus:ring-1 focus:ring-ring"
          />
          <Button
            onClick={() => setLS({ processed: true })}
            className="gap-2 self-start"
          >
            <Wand2 className="h-4 w-4" />
            Analyze
          </Button>
        </div>

        {/* Right: Strategy Tree + Output */}
        <div className="flex flex-col gap-3 min-h-0">
          {processed && result.strategies.length > 0 && (
            <StrategyBreakdownTree strategies={result.strategies} result={result} />
          )}

          {processed && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label>Generated Code</Label>
                {result.selectedCode && (
                  <Button variant="ghost" size="sm" onClick={() => copy(result.selectedCode, 'Code')}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
              <pre className="max-h-48 overflow-auto rounded-md border border-border bg-zinc-950 p-4 font-mono text-sm text-zinc-50 whitespace-pre-wrap">
                {result.selectedCode || (
                  <span className="text-muted-foreground">No matching strategies found</span>
                )}
              </pre>
            </div>
          )}

          {!processed && (
            <div className="flex flex-1 items-center justify-center rounded-md border border-dashed border-border text-xs text-muted-foreground">
              Paste a locator or HTML snippet and click Analyze
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
