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

const cookieParams = {
  aiUser: __ENV.AI_USER,
  aslbsa: __ENV.ASLBSA,
  aslbsacors: __ENV.ASLBSACORS,
  connectSid: __ENV.CONNECT_SID,
  aiSession: __ENV.AI_SESSION,
};
console.log("cookieParams", cookieParams);
export function makeGetRequest(endpoint) {
  if (!endpoint) {
    console.error("[ERROR] Endpoint not provided!");
    return;
  }

  group(`GET ${endpoint}`, () => {
    const url = `${baseUrl}${endpoint}`;
    let requestConfig = {};
    if (BEARER_TOKEN) {
      requestConfig = {
        headers: getCommonHeader(`Bearer ${BEARER_TOKEN}`),
      };
      console.log("bearer", requestConfig);
    } else if (cookieParams.connectSid && cookieParams.aiUser) {
      requestConfig = {
        headers: getCommonHeader(),
        cookies: {
          ai_user: cookieParams.aiUser,
          ASLBSA: cookieParams.aslbsa,
          ASLBSACORS: cookieParams.aslbsacors,
          "connect.sid": cookieParams.connectSid,
          ai_session: cookieParams.aiSession,
        },
      };
    } else {
      console.error("[ERROR] No authentication method available. Provide either Bearer token or valid cookies.");
      return;
    }

    let response;
    try {
      response = http.get(url, requestConfig);
      const responseTime = response.timings.duration;
      metrics.responseTime.add(responseTime);
      metrics.responseSize.add(response.body ? response.body.length : 0);

      switch (response.status) {
        case 0:
          metrics.timeoutErrors.add(1);
          logResponse(0, url, response, debugMode);
          break;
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
        case 502:
          metrics.status502.add(1);
          logResponse(502, url, response, debugMode);
          break;
        case 503:
          metrics.status503.add(1);
          logResponse(503, url, response, debugMode);
          break;
        case 504:
          metrics.status504.add(1);
          logResponse(504, url, response, debugMode);
          break;
        default:
          metrics.otherErrors.add(1);
          console.log("[Other] response.status", response.status);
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
        - Response: ${JSON.stringify(response, null, 2)}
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
