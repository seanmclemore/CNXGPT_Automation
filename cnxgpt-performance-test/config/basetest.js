// eslint-disable-next-line import/no-unresolved
import { check, sleep, group } from "k6";
// eslint-disable-next-line import/no-unresolved
import { __ITER, __VU } from "k6/execution";
// eslint-disable-next-line import/no-unresolved
import http from "k6/http";
import { metrics } from "./metrics.js";
import { defaults } from "./load-test-scenarios.js";
import { getCommonHeader } from "./headers.js";
import { logResponse } from "./utils/log-response.js";

if (__VU === 1 && __ITER === 0 && __ENV.RUN_ID) {
  console.log(`RUN_ID ${__ENV.RUN_ID}`);
}

const debugMode = __ENV.DEBUG_MODE === "true";
const baseUrl = __ENV.ENVIRONMENT || "https://qa-01-employee.ixplatform.ai/";
const BEARER_TOKEN = __ENV.AUTH_TOKEN || "";

const cookieParams = {
  aiUser: __ENV.AI_USER,
  aslbsa: __ENV.ASLBSA,
  aslbsacors: __ENV.ASLBSACORS,
  connectSid: __ENV.CONNECT_SID,
  aiSession: __ENV.AI_SESSION,
};
if (debugMode) {
  console.log("cookieParams", cookieParams);
}
/**
 * Makes an HTTP request with the specified method
 * @param {string} method - The HTTP method (GET, POST, etc.)
 * @param {string} endpoint - The API endpoint
 * @param {object} [payload] - The request payload (for POST, PUT, etc.)
 * @param {object} [options] - Additional options including custom cookies
 */
function makeRequest(method, endpoint, payload = null, options = {}) {
  if (!endpoint) {
    console.error("[ERROR] Endpoint not provided!");
    return;
  }

  let response;

  group(`${method} ${endpoint}`, () => {
    const url = `${baseUrl}${endpoint}`;
    let requestConfig = {};

    // Set up authentication
    if (BEARER_TOKEN) {
      requestConfig = {
        headers: { ...getCommonHeader(`Bearer ${BEARER_TOKEN}`), ...(options.headers || {}) },
      };
      console.log("bearer", requestConfig);
    } else if (options.cookies) {
      requestConfig = {
        headers: { ...getCommonHeader(), ...(options.headers || {}) },
        cookies: options.cookies,
      };
    } else if (cookieParams.connectSid && cookieParams.aiUser) {
      requestConfig = {
        headers: { ...getCommonHeader(), ...(options.headers || {}) },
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

    // Set timeout if provided in environment variables
    if (__ENV.TIMEOUT) {
      try {
        const timeout = parseInt(__ENV.TIMEOUT);

        if (!isNaN(timeout)) {
          if (debugMode) {
            console.log(`Setting request timeout to ${timeout}ms`);
          }
          requestConfig.timeout = `${timeout}ms`;
        } else {
          console.log(`Invalid timeout value: ${__ENV.TIMEOUT}. Using default timeout.`);
        }
      } catch (e) {
        console.log(`Error setting timeout: ${e.message}. Using default timeout.`);
      }
    }

    // For streaming endpoints, add the appropriate headers
    if (options.isEventStream) {
      requestConfig.headers = {
        ...requestConfig.headers,
        Accept: "text/event-stream",
      };
      requestConfig.responseType = "text";
    }

    try {
      switch (method.toUpperCase()) {
        case "GET":
          response = http.get(url, requestConfig);
          break;
        case "POST":
          response = http.post(url, payload ? JSON.stringify(payload) : null, requestConfig);
          break;
        case "PUT":
          response = http.put(url, payload ? JSON.stringify(payload) : null, requestConfig);
          break;
        case "DELETE":
          response = http.del(url, payload ? JSON.stringify(payload) : null, requestConfig);
          break;
        default:
          throw new Error(`Unsupported HTTP method: ${method}`);
      }

      // Process response
      const responseTime = response.timings.duration;
      metrics.responseTime.add(responseTime);
      metrics.responseSize.add(response.body ? response.body.length : 0);

      // Handle different status codes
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

      let isValidResponse = true;
      if (options.isEventStream && response.status === 200) {
        isValidResponse = response.body.includes("event:");
        if (isValidResponse) {
          console.log("Received valid event stream response");
          if (debugMode) {
            const events = parseEventStream(response.body);
            console.log(`Received ${events.length} events`);
            if (events.length > 0) {
              console.log("Sample events:", events.slice(0, 3));
            }
          }
        } else {
          console.error("Received 200 status but no valid event stream data");
        }
      } else {
        isValidResponse = isJson(response.body);
      }

      check(response, {
        "status is 200": (r) => r.status === 200,
        "response is valid": (r) => (options.isEventStream ? r.body.includes("event:") : isJson(r.body)),
      });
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

  if (debugMode) {
    console.log("Returning response:", response);
  }
  return response;
}

/**
 * Parse an event stream response into individual events
 * @param {string} body - The response body containing event stream data
 * @returns {Array} - Array of parsed event objects
 */
function parseEventStream(body) {
  if (!body) {
    return [];
  }

  const events = [];
  const lines = body.split("\n\n");

  for (const line of lines) {
    if (!line.trim()) {
      continue;
    }

    const eventLines = line.split("\n");
    const event = { type: "", data: "" };

    for (const eventLine of eventLines) {
      if (eventLine.startsWith("event:")) {
        event.type = eventLine.substring(6).trim();
      } else if (eventLine.startsWith("data:")) {
        event.data = eventLine.substring(5).trim();
        try {
          event.data = JSON.parse(event.data);
        } catch (e) {
          console.log("Error parsing JSON", e);
        }
      }
    }

    if (event.type || event.data) {
      events.push(event);
    }
  }

  return events;
}

// Wrapper functions for specific HTTP methods
export function makeGetRequest(endpoint, options) {
  return makeRequest("GET", endpoint, null, options);
}

export function makePostRequest(endpoint, payload, options) {
  return makeRequest("POST", endpoint, payload, options);
}

export function makePutRequest(endpoint, payload, options) {
  return makeRequest("PUT", endpoint, payload, options);
}

export function makeDeleteRequest(endpoint, payload, options) {
  return makeRequest("DELETE", endpoint, payload, options);
}

export default function () {
  // Log RUN_ID only once on first VU first iteration
  if (__VU === 1 && __ITER === 0 && __ENV.RUN_ID) {
    console.log(`RUN_ID ${__ENV.RUN_ID}`);
  }
}

function isJson(body) {
  try {
    JSON.parse(body);
    return true;
  } catch {
    return false;
  }
}
