// Method to return options based on the test name
// eslint-disable-next-line import/no-unresolved
import { fail } from "k6";

export function getTestOptions() {
  // Use the scenario parameter as defined in the YAML
  const scenario = __ENV.scenario || "smokeTest"; // Default to "smokeTest" if not provided
  const scenarios = getScenarios(scenario); // Get scenarios based on the scenario name
  const selectedScenario = scenarios && scenarios[scenario] ? scenarios[scenario] : null;

  if (!selectedScenario) {
    console.error(`Scenario for ${scenario} not found. Please check your test configuration.`);
    fail(`[ERROR] Scenario for ${scenario} not found. Please check your test configuration.`);
  }

  // Return the test options, using the scenario name as key
  return {
    scenarios: {
      [scenario]: selectedScenario,
    },
  };
}

// Default values
export const defaults = {
  VUS: parseInt(__ENV.VUS) || 1,
  DURATION: __ENV.DURATION || "1m",
  SLEEP_DURATION: parseFloat(__ENV.SLEEP_DURATION) || 1,
  TARGET_URL: __ENV.TARGET_URL || "https://cnxgpt-qa.azurewebsites.net",
  ITERATIONS: parseInt(__ENV.ITERATIONS) || 100,
};

// Common load test scenarios
export const getScenarios = (testName) => {
  const runId = __ENV.RUN_ID || "(LOCAL)"; // Use a default if RUN_ID is not provided
  console.log("RUN_ID", __ENV.RUN_ID);
  // Create a readable timestamp
  const timestamp = new Date().toISOString().replace("T", " ").slice(0, 19);

  return {
    smokeTest: {
      executor: "shared-iterations",
      vus: 10,
      iterations: 10,
      tags: { testid: `Run ${runId} - ${testName} - ${timestamp}` },
      // Note: A quick test to ensure the system is up and running without errors.
    },

    loadTest: {
      executor: "shared-iterations",
      vus: defaults.VUS,
      iterations: defaults.ITERATIONS,
      tags: { testid: `Run ${runId} - ${testName} - ${timestamp}` },
      // Note: Simulates expected user load to ensure the system can handle it.
    },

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

    enduranceTest: {
      executor: "constant-vus",
      vus: defaults.VUS,
      duration: defaults.DURATION,
      tags: { testid: `Run ${runId} - ${testName} - ${timestamp}` },
      // Note: Tests system stability over a prolonged period.
    },

    stressTest: {
      executor: "ramping-vus",
      stages: [
        { duration: "2m", target: defaults.VUS },
        { duration: "5m", target: Math.round(defaults.VUS * 2) },
        { duration: "2m", target: Math.round(defaults.VUS * 3) },
        { duration: "2m", target: 0 },
      ],
      tags: { testid: `Run ${runId} - ${testName} - ${timestamp}` },
      // Note: Pushes the system beyond its limits to see how it handles high load.
    },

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

    soakTest: {
      executor: "constant-vus",
      vus: Math.round(defaults.VUS * 0.5),
      duration: "2h",
      tags: { testid: `Run ${runId} - ${testName} - ${timestamp}` },
      // Note: Identifies memory leaks and other issues over an extended period.
    },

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
  };
};

// Common thresholds
export const thresholds = {
  http_req_duration: ["p(95)<35000"],
  http_req_failed: ["rate<0.01"],
  success: ["rate>0.95"],
  errors: ["rate<0.05"],
  timeout_errors: ["count<10"],
  server_500_errors: ["count<10"],
  response_time: ["p(95)<30000", "p(99)<35000"],
  requests_per_second: ["rate>=10"],
  data_transfer_rate: ["rate<1000000"], // 1MB/s
  validation_errors: ["count<5"],
  business_logic_errors: ["count<5"],
  status_401: [{ threshold: "count==0", abortOnFail: true }],
};

export function getTargetUrl(environment) {
  switch (environment) {
    case "dev":
      return "https://ix-hello2.azurewebsites.net";
    case "qa":
      return "https://cnxgpt-qa.azurewebsites.net";
    case "staging":
      return "https://hello-staging.ixplatform.ai";
    case "prod":
      return "https://hello.ixplatform.ai";
    case "gpo_qa":
      return "https://business.qa.homunculicious.com";
    case "gpo_staging":
      return "https://business.stg.ixhello.com";
    default:
      throw new Error(`Unknown environment: ${environment}`);
  }
}
