/**
 * K6 Load Test Scenarios Configuration
 *
 * Defines all available test scenarios and their configurations.
 * Each scenario uses a specific k6 executor that controls how VUs and iterations are scheduled.
 *
 * Executors used:
 * - per-vu-iterations: Each VU runs a fixed number of iterations (smokeTest, loadTest)
 * - ramping-vus: VUs ramp up/down through stages over time (rampTest, stressTest, spikeTest)
 * - constant-vus: Fixed number of VUs for a set duration (enduranceTest, soakTest)
 * - constant-arrival-rate: Fixed request rate regardless of response time (throughputTest)
 * - ramping-arrival-rate: Request rate ramps through stages over time (breakpointTest)
 *
 * Usage:
 *   npm run k6 -- <script>.pt.js --env scenario=<scenarioName> --env VUS=<number>
 *
 * Available scenarios:
 *   smokeTest       - Quick health check (10 VUs × 10 iterations)
 *   loadTest        - Normal load simulation (configurable VUs × iterations)
 *   rampTest        - Gradual ramp up/down over 24 minutes
 *   enduranceTest   - Constant load for a set duration
 *   stressTest      - Gradual real-world ramp to peak VUs with hold phases (19 minutes)
 *   throughputTest  - Constant request rate (100 req/min)
 *   soakTest        - Extended 2-hour run at 50% VUs
 *   spikeTest       - Sudden 5× VU spike and drop (3 minutes)
 *   breakpointTest  - Ramp request rate to find the breaking point (19 minutes)
 */

// eslint-disable-next-line import/no-unresolved
import { fail } from "k6";

/**
 * Method to return options based on the test name
 *
 * Uses the scenario parameter to determine which test scenario to run.
 * Fails the test with an error message if the scenario is not found.
 *
 * @returns {Object} Test options including scenarios and thresholds.
 */
export function getTestOptions() {
  // Use the scenario parameter as defined in the YAML
  const scenario = __ENV.scenario || "smokeTest"; // Default to "smokeTest" if not provided
  const scenarios = getScenarios(scenario); // Get scenarios based on the scenario name
  const selectedScenario = scenarios && scenarios[scenario] ? scenarios[scenario] : null;

  if (!selectedScenario) {
    console.error(`Scenario for ${scenario} not found. Please check your test configuration.`);
    fail(`[ERROR] Scenario for ${scenario} not found. Please check your test configuration.`);
  }

  // Return the test options, using the scenario name as key and including thresholds
  return {
    scenarios: {
      [scenario]: selectedScenario,
    },
    thresholds: thresholds,
  };
}

/**
 * Default configuration values.
 * Override via environment variables: --env VUS=50 --env DURATION=5m --env ITERATIONS=200
 */
export const defaults = {
  VUS: parseInt(__ENV.VUS) || 1,
  DURATION: __ENV.DURATION || "1m",
  SLEEP_DURATION: parseFloat(__ENV.SLEEP_DURATION) || 1,
  TARGET_URL: __ENV.TARGET_URL || "https://cnxgpt-qa.azurewebsites.net",
  ITERATIONS: parseInt(__ENV.ITERATIONS) || 100,
};

/**
 * Returns all scenario configurations.
 * Each scenario is tagged with the run ID and timestamp for traceability in reports.
 */
export const getScenarios = (testName) => {
  const runId = __ENV.RUN_ID || "(LOCAL)";
  //console.log("RUN_ID", __ENV.RUN_ID);
  // Create a readable timestamp
  const timestamp = new Date().toISOString().replace("T", " ").slice(0, 19);

  return {
    /**
     * smokeTest - Quick health check
     * Executor: per-vu-iterations
     * Runs 10 VUs with 10 iterations each (100 total requests).
     * Duration: ~30 seconds depending on response times.
     * Use case: Verify the system is up and endpoints respond correctly.
     */
    smokeTest: {
      executor: "per-vu-iterations",
      vus: 10,
      iterations: 10,
      tags: { testid: `Run ${runId} - ${testName} - ${timestamp}` },
      // Note: A quick test to ensure the system is up and running without errors.
    },

    /**
     * loadTest - Normal load simulation
     * Executor: per-vu-iterations
     * Runs configurable VUs with configurable iterations.
     * Duration: Depends on VUs, iterations, and response times.
     * Use case: Simulate expected production traffic levels.
     */
    loadTest: {
      executor: "per-vu-iterations",
      vus: defaults.VUS,
      iterations: defaults.ITERATIONS,
      tags: { testid: `Run ${runId} - ${testName} - ${timestamp}` },
      // Note: Simulates expected user load to ensure the system can handle it.
    },

    /**
     * rampTest - Gradual ramp up/down
     * Executor: ramping-vus
     * 5 stages: 20% → 50% → 100% → 50% → 20% of target VUs.
     * Duration: 24 minutes total.
     * Use case: Find the performance threshold where response times degrade.
     */
    rampTest: {
      executor: "ramping-vus",
      stages: [
        { duration: "2m", target: Math.round(defaults.VUS * 0.2) },
        { duration: "5m", target: Math.round(defaults.VUS * 0.5) },
        { duration: "10m", target: defaults.VUS },
        { duration: "5m", target: Math.round(defaults.VUS * 0.5) },
        { duration: "2m", target: Math.round(defaults.VUS * 0.2) },
      ],
      tags: { testid: `Run ${runId} - ${testName} - ${timestamp}` },
      // Note: Gradually increases load to identify performance thresholds.
    },

    /**
     * enduranceTest - Constant load for a set duration
     * Executor: constant-vus
     * Runs a fixed number of VUs for the configured duration.
     * Duration: Configurable (default: 1 minute).
     * Use case: Verify system stability under sustained load.
     */
    enduranceTest: {
      executor: "constant-vus",
      vus: defaults.VUS,
      duration: defaults.DURATION,
      tags: { testid: `Run ${runId} - ${testName} - ${timestamp}` },
      // Note: Tests system stability over a prolonged period.
    },

    /**
     * stressTest - Real-world stress simulation
     * Executor: ramping-vus
     * 7 stages: gradual ramp to 25% → hold → ramp to 75% → hold → ramp to 100% → hold at peak → ramp down.
     * Duration: ~19 minutes total.
     * Use case: Simulate realistic traffic growth patterns — gradual ramp-up, sustained peaks, and recovery.
     */
    stressTest: {
      executor: "ramping-vus",
      stages: [
        { duration: "2m", target: Math.round(defaults.VUS * 0.25) }, // Warm up to 25%
        { duration: "3m", target: Math.round(defaults.VUS * 0.25) }, // Hold at 25% — baseline stability
        { duration: "2m", target: Math.round(defaults.VUS * 0.75) }, // Ramp to 75%
        { duration: "3m", target: Math.round(defaults.VUS * 0.75) }, // Hold at 75% — observe behaviour
        { duration: "2m", target: defaults.VUS }, // Ramp to 100% peak
        { duration: "5m", target: defaults.VUS }, // Hold at peak — sustained stress
        { duration: "2m", target: 0 }, // Ramp down
      ],
      tags: { testid: `Run ${runId} - ${testName} - ${timestamp}` },
      // Note: Simulates realistic traffic growth with hold periods to observe system stability at each level.
    },

    /**
     * throughputTest - Constant request rate
     * Executor: constant-arrival-rate
     * Sends 100 requests per minute regardless of response time.
     * k6 allocates VUs as needed (up to maxVUs) to maintain the rate.
     * Duration: Configurable (default: 1 minute).
     * Use case: Verify the system can sustain a specific throughput.
     */
    throughputTest: {
      executor: "constant-arrival-rate",
      rate: 100,
      timeUnit: "1m",
      duration: defaults.DURATION,
      preAllocatedVUs: 20,
      maxVUs: Math.max(defaults.VUS, 20), // Ensure maxVUs is at least 20
      tags: { testid: `Run ${runId} - ${testName} - ${timestamp}` },
      // Note: Ensures the system can handle a specific number of requests per time unit.
    },

    /**
     * soakTest - Extended duration test
     * Executor: constant-vus
     * Runs at 50% of target VUs for 2 hours.
     * Duration: 2 hours.
     * Use case: Identify memory leaks, resource exhaustion, and degradation over time.
     */
    soakTest: {
      executor: "constant-vus",
      vus: Math.round(defaults.VUS * 0.5),
      duration: "2h",
      tags: { testid: `Run ${runId} - ${testName} - ${timestamp}` },
      // Note: Identifies memory leaks and other issues over an extended period.
    },

    /**
     * spikeTest - Sudden traffic spike
     * Executor: ramping-vus
     * 4 stages: 50% VUs → 5× VUs (spike) → 50% VUs → 0.
     * Duration: 3 minutes total.
     * Use case: Test how the system handles sudden, extreme traffic surges.
     */
    spikeTest: {
      executor: "ramping-vus",
      stages: [
        { duration: "1m", target: Math.round(defaults.VUS * 0.5) },
        { duration: "30s", target: Math.round(defaults.VUS * 5) },
        { duration: "1m", target: Math.round(defaults.VUS * 0.5) },
        { duration: "30s", target: 0 },
      ],
      tags: { testid: `Run ${runId} - ${testName} - ${timestamp}` },
      // Note: Tests the system's ability to handle sudden and extreme increases in load.
    },

    /**
     * breakpointTest - Find the endpoint's breaking point
     * Executor: ramping-arrival-rate
     * Controls the request RATE (requests per second), not the number of VUs.
     * k6 auto-allocates VUs from preAllocatedVUs up to maxVUs to meet the target rate.
     * 5 stages: hold → ramp to stage 2 → ramp to stage 3 → ramp to stage 4 → ramp down.
     * Duration: 19 minutes total.
     *
     * Default rates: 10 → 50 → 100 → 200 requests/second
     * Override via: --env START_RATE=5 --env STAGE_2_RATE=20 --env STAGE_3_RATE=50 --env STAGE_4_RATE=100
     *
     * When the server can't keep up with the target rate, response times spike
     * and errors start appearing — that's the breakpoint.
     *
     * Use case: Identify the maximum request rate each endpoint can handle before failing.
     */
    /**
     * journeyTest - Realistic end-to-end user journey
     * Executor: ramping-vus
     * 7 stages: gradual ramp to 25% → hold → ramp to 75% → hold → ramp to 100% → hold at peak → ramp down.
     * Duration: ~22 minutes total.
     * Use case: Simulate real users navigating the full app workflow (assistants → conversations → messages → chat).
     * Longer hold times than stressTest to account for the ~90s iteration time of the user journey.
     * Recommended VUs: 100–2000. Fits within a 25-minute session window.
     */
    journeyTest: {
      executor: "ramping-vus",
      stages: [
        { duration: "2m", target: Math.round(defaults.VUS * 0.25) }, // Warm up to 25%
        { duration: "4m", target: Math.round(defaults.VUS * 0.25) }, // Hold at 25% — baseline stability
        { duration: "2m", target: Math.round(defaults.VUS * 0.75) }, // Ramp to 75%
        { duration: "4m", target: Math.round(defaults.VUS * 0.75) }, // Hold at 75% — observe behaviour
        { duration: "2m", target: defaults.VUS }, // Ramp to 100% peak
        { duration: "6m", target: defaults.VUS }, // Hold at peak — sustained load
        { duration: "2m", target: 0 }, // Ramp down
      ],
      tags: { testid: `Run ${runId} - ${testName} - ${timestamp}` },
    },

    breakpointTest: {
      executor: "ramping-arrival-rate",
      startRate: parseInt(__ENV.START_RATE) || 10,
      timeUnit: "1s",
      preAllocatedVUs: parseInt(__ENV.PRE_ALLOCATED_VUS) || 50,
      maxVUs: parseInt(__ENV.MAX_VUS) || 500,
      stages: [
        { duration: __ENV.BP_STAGE_1_DURATION || "2m", target: parseInt(__ENV.START_RATE) || 10 },
        { duration: __ENV.BP_STAGE_2_DURATION || "5m", target: parseInt(__ENV.STAGE_2_RATE) || 50 },
        { duration: __ENV.BP_STAGE_3_DURATION || "5m", target: parseInt(__ENV.STAGE_3_RATE) || 100 },
        { duration: __ENV.BP_STAGE_4_DURATION || "5m", target: parseInt(__ENV.STAGE_4_RATE) || 200 },
        { duration: __ENV.BP_STAGE_5_DURATION || "2m", target: 0 },
      ],
      tags: { testid: `Run ${runId} - ${testName} - ${timestamp}` },
      // Note: Gradually increases request rate to find the endpoint's breaking point.
      // k6 auto-allocates VUs to meet the target rate. When the system can't keep up,
      // response times spike and errors appear — that's the breakpoint.
    },
  };
};

/**
 * Common thresholds applied to all scenarios.
 *
 * http_req_duration:
 *   Aborts smoke/load tests if avg response time exceeds AVG_RESPONSE_TIME (default: 25s).
 *   Disabled for stress/breakpoint/spike/ramp — slow responses are expected when pushing limits.
 *
 * http_req_failed:
 *   ALWAYS aborts if error rate is too high — catches expired cookies (401), server down, etc.
 *   Stress/breakpoint tolerate up to 50% errors (some failures expected under extreme load).
 *   Other scenarios abort at 1% errors.
 *   30s delay prevents false aborts during initial ramp-up.
 */
const scenario = __ENV.scenario || "smokeTest";
const isStressScenario = ["stressTest", "breakpointTest", "spikeTest", "rampTest", "journeyTest"].includes(scenario);

export const thresholds = {
  http_req_duration: [
    {
      threshold: `avg<${__ENV.AVG_RESPONSE_TIME || 25000}`,
      abortOnFail: !isStressScenario,
    },
  ],
  http_req_failed: [
    {
      threshold: isStressScenario ? "rate<0.50" : "rate<0.01",
      abortOnFail: true,
      delayAbortEval: isStressScenario ? "30s" : "10s",
    },
  ],
};
