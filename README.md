# QA-Forge

**Privacy-first QA & AI testing developer toolkit**

QA-Forge is a browser-first set of utility tools for automation engineers, QA developers, test planners, and security-conscious teams. It helps solve common QA pain points such as brittle locators, opaque API payloads, fragile test scripts, and log privacy — all with local-only AI support.

> All data and AI processing stay local: browser-based WebLLM or local model servers like Ollama and LM Studio.

---

## Who this is for

- Automation engineers and UI test developers who need resilient locators, code generation, or script conversion.
- QA analysts and test planners who want faster scenario generation and Gherkin creation.
- API testers and backend developers who need payload diffing, JWT inspection, or schema conversions.
- Security and observability teams who need log masking and safe local AI workflows.

---

## Tool suite

### Test Automation & Locator Engine

- **Locator Sanitizer & Code Generator** — fixes brittle CSS/XPath selectors and generates Page Object pattern code. Ideal for automation engineers creating stable UI tests.
- **JSON to Interface Converter** — converts JSON payloads into TypeScript, Java POJOs, or Python Pydantic models. Ideal for API testers and developers who want strongly typed test data.
- **CI/CD Cron Decoder** — decodes and previews cron expressions for Unix, GitHub Actions, and Jenkins. Ideal for release engineers, SREs, and QA owners validating scheduled jobs.

### Data Validation & Utility

- **Semantic Payload Diff Engine** — shows line- and character-level differences for API responses, making it easier to compare API versions and regression output. Ideal for API testers and debugging engineers.
- **JWT Decoder & Claims Inspector** — decodes tokens locally and displays header/payload details, expiration, and claims. Ideal for security testers and backend developers.
- **Boundary & Fuzz Data Generator** — generates edge-case and payload fuzz values for SQL injection, XSS, Unicode, and boundary testing. Ideal for QA engineers who want stronger test coverage.

### AI Testing Sandbox

- **HTML to Resilient Locator (AI)** — generates robust CSS/XPath selectors from raw HTML markup. Ideal for automation engineers who want resilient locators without trial-and-error.
- **Requirements to Gherkin (AI)** — transforms natural language requirements into Gherkin feature files. Ideal for BDD testers, QA analysts, and product/test alignment.
- **AI Test Scenario Brainstormer** — expands requirements into comprehensive test scenarios, including boundaries and combinatorial cases. Ideal for test planners and quality leads.

### Operations & Observability

- **Log Masker & Anonymizer** — removes sensitive data such as emails, IPs, and credit card numbers from logs before sharing. Ideal for support, security, and privacy-aware QA workflows.
- **cURL to Automation Script** — converts cURL commands to Axios, Python requests, or Java RestAssured code. Ideal for automation engineers and backend developers translating manual requests into automation scripts.

---

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## AI provider setup

QA-Forge supports WebLLM in the browser and local model servers.

### 1. WebLLM (in-browser, no backend)

- Select **WebLLM** in the Model Manager.
- Click **Load Model** and allow the browser to download the model.
- Requires WebGPU support on Chromium-based browsers.

### 2. Ollama (local server)

```bash
# Install: https://ollama.com
ollama pull llama3.2
```

- Select **Ollama** in the Model Manager.
- Use `http://localhost:11434` as the default URL.
- Click **Search** then **Connect**.

### 3. LM Studio (local server)

- Download from [lmstudio.ai](https://lmstudio.ai).
- Start the local server (default port `1234`).
- Select **LM Studio** in the Model Manager.
- Configure the URL, click **Search**, then **Connect**.

---

## Tech stack

| Layer         | Technology                           |
| ------------- | ------------------------------------ |
| Framework     | Next.js 16.2 (App Router)            |
| Language      | TypeScript                           |
| Styling       | Tailwind CSS v4, shadcn/ui           |
| State         | Zustand                              |
| AI            | `@mlc-ai/web-llm`, Ollama, LM Studio |
| Editor        | Monaco Editor                        |
| Notifications | Sonner                               |
| Icons         | Lucide React                         |

---

## Architecture

```
src/
├── app/                  # Next.js App Router layout & page
│   ├── globals.css       # theme and base styles
│   └── layout.tsx        # server layout and theme initialization
├── components/
│   ├── layout/           # app shell and navigation
│   ├── ui/               # reusable UI primitives
│   └── tools/            # individual tool modules
├── hooks/                # shared client hooks and lazy loader
├── lib/                  # AI client, tool registry, and utilities
├── store/                # Zustand persistence for UI and tool state
└── types/                # shared TypeScript types
```

All UI and tool execution is client-side. Local storage persists only provider preferences and settings; AI model state remains session-only.

---

## Scripts

| Command         | Description              |
| --------------- | ------------------------ |
| `npm run dev`   | Start development server |
| `npm run build` | Build for production     |
| `npm run start` | Start built app          |
| `npm run lint`  | Run ESLint               |

---

## Project improvements

This repo now includes a basic test scaffold and CI path.

- automated tests using Vitest are included for utility code
- GitHub Actions CI validates install, lint, build, and tests
- add screenshots or demo GIFs for the main app
- add deployment instructions and live preview link

---

## License

MIT
