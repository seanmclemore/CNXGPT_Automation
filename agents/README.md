# 🤖 Flaky Test Analysis Agent

An AI-powered agent that analyzes Playwright test execution results, identifies flaky tests, classifies failure root causes, and generates actionable fix suggestions.

## How It Works

1. Playwright runs your tests and outputs results to `test-results/` (JSON + JUnit XML)
2. The agent reads the results, collects error messages, screenshots, and source code context
3. Sends the failure data to OpenAI (GPT-4o) for analysis
4. Outputs a detailed report with root cause classification and suggested fixes

## Setup

### 1. Add your OpenAI API key to `.env`

```env
OPENAI_API_KEY=sk-...
```

### 2. Ensure the JSON reporter is enabled

The agent requires Playwright's JSON reporter. It is automatically added via `playwright.config.js`:

```js
["json", { outputFile: "test-results/results.json" }]
```

## Usage

### Run after a test execution:

```bash
# Run your tests first
npx playwright test --project=chrome --grep "@hotfix-1.10.2" --workers=1

# Then analyze the results
node agents/analyze-results.js
```

### Or use the npm script:

```bash
npm run test:analyze
```

### Custom report path:

```bash
node agents/analyze-results.js --report path/to/results.json
```

## Output

The agent generates:
- **Terminal output** — Colored summary of failures with suggested fixes
- **Markdown report** — `agents/reports/analysis-<timestamp>.md` with full details

## Failure Categories

| Category | Description | Example |
|----------|-------------|---------|
| 🔴 `strict-mode` | Locator matched multiple elements | `getByTestId('home-button')` resolved to 2 elements |
| 🟡 `timing` | Element not visible/ready in time | `waitFor` timeout, search bar not loaded |
| 🟠 `backend-delay` | Data not propagated after create/update | Assistant not found after reload |
| 🔵 `locator` | Selector doesn't match any element | `#textarea-error-message` not found |
| 🟣 `test-data` | Test data issues | Shared assistant names across parallel tests |
| 🟢 `real-bug` | Actual application regression | Expected behavior changed |
| ⚪ `infrastructure` | Network/env issues | Timeout, DNS, auth failures |

## Architecture

```
agents/
├── README.md                   # This file
├── analyze-results.js          # Main entry point
├── lib/
│   ├── report-parser.js        # Parses Playwright JSON/XML results
│   ├── context-collector.js    # Collects source code and error context
│   ├── ai-analyzer.js          # OpenAI GPT-4o integration for analysis
│   └── report-generator.js     # Generates markdown/terminal reports
└── reports/                    # Generated analysis reports
```

