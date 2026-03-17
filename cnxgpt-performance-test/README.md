# K6 Performance Testing

## Prerequisites

Install k6:

```bash
brew install k6
```

Verify installation:

```bash
k6 version
```

## Authentication

All tests require browser cookies for authentication. You get the cookie string from Chrome DevTools (Application → Cookies or Network tab → copy the `Cookie` header).

### Before (old process)

You had to manually split the cookie string and pass each cookie as a separate environment variable:

```bash
AI_USER='x+TzCciB+BRbiV6N9IiRw+|2025-05-12T15:25:39.820Z' \
ASLBSA='0003e1b38ef8...' \
ASLBSACORS='0003e1b38ef8...' \
ACCESS_TOKEN='eyJhbGci...' \
REFRESH_TOKEN='eyJraWQi...' \
k6 run \
--env ENVIRONMENT=https://qa-01-employee.ixplatform.ai/ \
--env scenario=stressTest \
--env VUS=100 \
cnxgpt-performance-test/scripts/list-assistants.pt.js
```

### Now (new process)

Paste the full cookie string into the `.env` file — no splitting, no quotes needed. Same string you use in the pipeline:

1. Open the root `.env` file and set `K6_COOKIES` with the full cookie string:

```
K6_COOKIES=ai_user=x+TzCciB+BRbiV6N9IiRw+|2025-05-12T15:25:39.820Z; ASLBSA=0003e1b38ef8...; ASLBSACORS=0003e1b38ef8...; access_token=eyJhbGci...; refresh_token=eyJraWQi...; ai_session=Tl90Wv+...
```

2. Run any test:

```bash
npm run k6 -- <script-name>
```

### Pipeline

Paste the same cookie string into the `cookies` pipeline parameter. The pipeline splits it automatically. No changes to the pipeline.

## Available Tests

| Script | Endpoint | Method |
|---|---|---|
| `list-assistants.pt.js` | `/api/assistants/v2?endpoint=assistants` | GET |
| `user.pt.js` | `/api/user` | GET |
| `balance.pt.js` | `/api/balance` | GET |
| `conversations.pt.js` | `/api/convos` | GET |
| `endpoints.pt.js` | `/api/endpoints` | GET |
| `models.pt.js` | `/api/models` | GET |
| `tools.pt.js` | `/api/assistants/v2/tools` | GET |
| `access-level.pt.js` | `/api/accesslevel` | GET |
| `get-message.pt.js` | `/api/messages/{conversationId}` | GET |
| `chat-with-assistant.pt.js` | `/api/assistants/v2/chat` | POST (SSE) |

## Running Tests

### Smoke test (default)

```bash
npm run k6 -- list-assistants.pt.js
```

### With a specific scenario

```bash
npm run k6 -- list-assistants.pt.js --env scenario=loadTest --env VUS=10 --env ITERATIONS=50
```

### With debug logging

```bash
npm run k6 -- user.pt.js --env DEBUG_MODE=true
```

### Stress test

```bash
npm run k6 -- list-assistants.pt.js --env scenario=stressTest --env VUS=100
```

### Run all smoke tests

```bash
npm run k6:all
```

### Run all stress tests (with per-endpoint VUs)

```bash
npm run k6:stress
```

This reads the VU config from `config/stress-config.js`. Edit that file to change VUs per endpoint.

### Run all breakpoint tests (with per-endpoint rates)

```bash
npm run k6:breakpoint
```

This reads the rate config from `config/breakpoint-config.js`. Edit that file to change request rates per endpoint:

```js
module.exports = {
  "list-assistants.pt.js": { startRate: 5, stage2: 20, stage3: 50, stage4: 100, preAllocatedVUs: 30, maxVUs: 200 },
  "user.pt.js": { startRate: 10, stage2: 50, stage3: 100, stage4: 200, preAllocatedVUs: 50, maxVUs: 500 },
  ...
};
```

Each endpoint runs for 19 minutes (5 stages). Total time for all 9 endpoints: ~2 hours 51 minutes.

### Run all stress tests with custom VUs per endpoint (manual)

```bash
npm run k6 -- list-assistants.pt.js --env scenario=stressTest --env VUS=50 && \
npm run k6 -- user.pt.js --env scenario=stressTest --env VUS=100 && \
npm run k6 -- balance.pt.js --env scenario=stressTest --env VUS=30 && \
npm run k6 -- conversations.pt.js --env scenario=stressTest --env VUS=75 && \
npm run k6 -- endpoints.pt.js --env scenario=stressTest --env VUS=20 && \
npm run k6 -- models.pt.js --env scenario=stressTest --env VUS=40 && \
npm run k6 -- tools.pt.js --env scenario=stressTest --env VUS=25 && \
npm run k6 -- access-level.pt.js --env scenario=stressTest --env VUS=50 && \
npm run k6 -- get-message.pt.js --env scenario=stressTest --env VUS=60
```

### Target a different environment

```bash
npm run k6 -- balance.pt.js --env ENVIRONMENT=https://employee.ixhello.com/
```

## Test Scenarios

All scenarios are defined in `config/load-test-scenarios.js`.

### smokeTest (default)
- **Executor:** `per-vu-iterations`
- **Config:** 10 VUs × 10 iterations (100 total requests)
- **Duration:** ~30 seconds
- **Use case:** Quick health check — verify the system is up and endpoints respond correctly.
```bash
npm run k6 -- user.pt.js
```

### loadTest
- **Executor:** `per-vu-iterations`
- **Config:** Configurable VUs × iterations
- **Duration:** Depends on VUs, iterations, and response times
- **Use case:** Simulate expected production traffic levels.
```bash
npm run k6 -- user.pt.js --env scenario=loadTest --env VUS=10 --env ITERATIONS=50
```

### rampTest
- **Executor:** `ramping-vus`
- **Config:** 5 stages — 20% → 50% → 100% → 50% → 20% of target VUs
- **Duration:** 24 minutes
- **Use case:** Find the performance threshold where response times start to degrade.
```bash
npm run k6 -- user.pt.js --env scenario=rampTest --env VUS=50
```

### enduranceTest
- **Executor:** `constant-vus`
- **Config:** Fixed VUs for a set duration
- **Duration:** Configurable (default: 1 minute)
- **Use case:** Verify system stability under sustained load.
```bash
npm run k6 -- user.pt.js --env scenario=enduranceTest --env VUS=20 --env DURATION=10m
```

### stressTest
- **Executor:** `ramping-vus`
- **Config:** 4 stages — VUs → 2× VUs → 3× VUs → 0
- **Duration:** 11 minutes
- **Use case:** Push beyond system limits to see how it handles extreme load and recovers.
```bash
npm run k6 -- user.pt.js --env scenario=stressTest --env VUS=50
```

### throughputTest
- **Executor:** `constant-arrival-rate`
- **Config:** 100 requests per minute, k6 auto-allocates VUs to maintain the rate
- **Duration:** Configurable (default: 1 minute)
- **Use case:** Verify the system can sustain a specific request throughput.
```bash
npm run k6 -- user.pt.js --env scenario=throughputTest --env DURATION=5m
```

### soakTest
- **Executor:** `constant-vus`
- **Config:** 50% of target VUs for 2 hours
- **Duration:** 2 hours
- **Use case:** Identify memory leaks, resource exhaustion, and performance degradation over time.
```bash
npm run k6 -- user.pt.js --env scenario=soakTest --env VUS=20
```

### spikeTest
- **Executor:** `ramping-vus`
- **Config:** 4 stages — 50% VUs → 5× VUs (spike) → 50% VUs → 0
- **Duration:** 3 minutes
- **Use case:** Test how the system handles sudden, extreme traffic surges.
```bash
npm run k6 -- user.pt.js --env scenario=spikeTest --env VUS=20
```

### breakpointTest
- **Executor:** `ramping-arrival-rate`
- **Config:** Ramps request rate through 5 stages. Unlike other scenarios, this controls the **request rate** (requests/second), not the number of VUs. k6 auto-allocates VUs to meet the target rate.
- **Duration:** 19 minutes
- **Default stages:** 10 → 50 → 100 → 200 requests/second → ramp down
- **Use case:** Identify the maximum request rate each endpoint can handle before failing. When the server can't keep up, response times spike and errors appear — that's the breakpoint.

```bash
# With defaults (10 → 50 → 100 → 200 req/s)
npm run k6 -- user.pt.js --env scenario=breakpointTest

# With custom rates
npm run k6 -- user.pt.js --env scenario=breakpointTest --env START_RATE=5 --env STAGE_2_RATE=20 --env STAGE_3_RATE=50 --env STAGE_4_RATE=100 --env PRE_ALLOCATED_VUS=30 --env MAX_VUS=200
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `scenario` | `smokeTest` | Test scenario |
| `ENVIRONMENT` | `https://qa-01-employee.ixplatform.ai/` | Target URL |
| `VUS` | `1` | Virtual users |
| `DURATION` | `1m` | Test duration |
| `ITERATIONS` | `100` | Iterations per VU |
| `TIMEOUT` | — | HTTP request timeout (ms) |
| `DEBUG_MODE` | `false` | Verbose logging |
| `AVG_RESPONSE_TIME` | `25000` | Avg response time threshold (ms) |
| `START_RATE` | `10` | Breakpoint test: initial requests/second |
| `STAGE_2_RATE` | `50` | Breakpoint test: stage 2 requests/second |
| `STAGE_3_RATE` | `100` | Breakpoint test: stage 3 requests/second |
| `STAGE_4_RATE` | `200` | Breakpoint test: stage 4 requests/second |
| `PRE_ALLOCATED_VUS` | `50` | Breakpoint test: pre-allocated VU pool |
| `MAX_VUS` | `500` | Breakpoint test: maximum VUs k6 can spin up |

## HTML Report

An HTML report is auto-generated at `reports/report.html` after each test run. No extra commands needed.

### What the report shows

- **Summary table** per run: test name, scenario, response times (avg/min/med/max/p90/p95), requests, failed %, checks, VUs, iterations, and duration
- **Detail cards** per test: response time breakdown, network stats, status codes, checks, and execution metrics (VUs, iterations, total duration, req/s)

### Run grouping

Tests are grouped by **run ID**. All tests executed within the same batch share a single run ID, so they appear together in the report — even if the batch takes hours (e.g. stress tests).

- The latest run appears **expanded** at the top (green header)
- Previous runs appear **collapsed** below (grey headers, click to expand)
- A run ID expires after 3 hours. After that, a new run ID is created automatically

### History

Every test run saves a timestamped JSON file in `reports/` (e.g. `user_2026-03-13T14-30-00.json`). These are never overwritten, so you keep full history of all executions. The HTML report rebuilds with all JSON files every time you run a test.

### Commands

| Command | Description |
|---|---|
| `npm run k6 -- <script>` | Run a test — report auto-generates |
| `npm run k6:all` | Run all smoke tests — report auto-generates |
| `npm run k6:stress` | Run all stress tests — report auto-generates |
| `npm run k6:breakpoint` | Run all breakpoint tests — report auto-generates with per-stage analysis |
| `npm run k6:report` | Regenerate the report from existing JSON files |
| `npm run k6:newrun` | Force a new run ID (start a fresh batch within the 3-hour window) |

### Clearing history

Delete the JSON files in `reports/` to start fresh:

```bash
rm cnxgpt-performance-test/reports/*.json
```

## Project Structure

```
cnxgpt-performance-test/
├── load-test.yml                    # ADO pipeline definition
├── config/
│   ├── basetest.js                  # HTTP request engine + cookie parsing
│   ├── headers.js                   # Common HTTP headers
│   ├── load-test-scenarios.js       # Scenario definitions + thresholds
│   ├── metrics.js                   # Custom k6 metrics
│   ├── setup.js                     # Common setup function
│   ├── stress-config.js             # Per-endpoint VU config for stress tests
│   ├── breakpoint-config.js         # Per-endpoint rate config for breakpoint tests
│   └── utils/
│       ├── run-k6.js                # Local test runner (reads .env, runs k6)
│       ├── run-stress.js            # Stress test runner (reads stress-config.js)
│       ├── run-breakpoint.js        # Breakpoint test runner (reads breakpoint-config.js)
│       ├── generate-report.js       # HTML report generator
│       ├── chat-utils.js            # Chat payload builder
│       └── log-response.js          # Debug response logger
├── reports/                         # JSON summaries + HTML report (auto-generated)
└── scripts/                         # Test scripts (*.pt.js)
```

## Thresholds

- `http_req_duration avg < 25s` (configurable via `AVG_RESPONSE_TIME`)
- `http_req_failed rate < 1%`

