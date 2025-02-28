// eslint-disable-next-line import/no-unresolved
import { check, sleep, group } from "k6";
// eslint-disable-next-line import/no-unresolved
import http from "k6/http";
import { metrics } from "./metrics.js";
import { defaults, getTargetUrl } from "./load-test-scenarios.js";
import { getCommonHeader } from "./headers.js";
import { logResponse } from "./utils/log-response.js";

const debugMode = __ENV.DEBUG_MODE === "true";
const environment = __ENV.ENVIRONMENT || "qa";
const baseUrl = getTargetUrl(environment);
const BEARER_TOKEN = __ENV.AUTH_TOKEN || "";

export function makeGetRequest(endpoint) {
  if (!endpoint) {
    console.error("[ERROR] Endpoint not provided!");
    return;
  }

  group(`GET ${endpoint}`, () => {
    const url = `${baseUrl}${endpoint}`;
    const headers = getCommonHeader(`Bearer ${BEARER_TOKEN}`);

    let response;
    try {
      response = http.get(url, { headers });
      const responseTime = response.timings.duration;
      metrics.responseTime.add(responseTime);
      metrics.responseSize.add(response.body.length);

      switch (response.status) {
        case 200:
          metrics.status200.add(1);
          logResponse(200, url, response, debugMode);
          break;
        case 400:
          metrics.status400.add(1);
          logResponse(400, url, response, debugMode);
          break;
        case 401:
          metrics.status401.add(1);
          logResponse(401, url, response, debugMode);
          break;
        case 403:
          metrics.status403.add(1);
          logResponse(403, url, response, debugMode);
          break;
        case 404:
          metrics.status404.add(1);
          logResponse(404, url, response, debugMode);
          break;
        case 500:
          metrics.serverErrors.add(1);
          logResponse(500, url, response, debugMode);
          break;
        default:
          metrics.otherErrors.add(1);
          logResponse(response.status, url, response, debugMode);
          break;
      }

      check(response, {
        "status is 200": (r) => r.status === 200,
        "response is valid JSON": (r) => isJson(r.body),
      });

      metrics.successCount.add(1);
    } catch (error) {
      metrics.otherErrors.add(1);
      console.error(`
        [REQUEST FAILED]
        - Time: ${new Date().toISOString()}
        - Error: ${error.message}
      `);
    }

    sleep(defaults.SLEEP_DURATION);
  });
}

function isJson(body) {
  try {
    JSON.parse(body);
    return true;
  } catch {
    return false;
  }
}
