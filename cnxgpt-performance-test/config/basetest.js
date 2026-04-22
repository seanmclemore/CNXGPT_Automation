// eslint-disable-next-line import/no-unresolved
import { check, sleep, group } from "k6";
// eslint-disable-next-line import/no-unresolved
import http from "k6/http";
import { metrics } from "./metrics.js";
import { defaults } from "./load-test-scenarios.js";
import { getCommonHeader } from "./headers.js";
import { logResponse } from "./utils/log-response.js";

export const debugMode = __ENV.DEBUG_MODE === "true";
export const baseUrl = (__ENV.ENVIRONMENT || "https://qa-01-employee.ixplatform.ai").replace(/\/+$/, "");

/**
 * Parses a full cookie string (e.g. "ai_user=abc; access_token=xyz; ...") into an object.
 * This allows running locally by passing a single COOKIES env var instead of splitting manually.
 * @param {string} cookieString - The raw cookie string from the browser
 * @returns {object} Parsed cookie key-value pairs
 */
export function parseCookieString(cookieString) {
  const parsed = {};
  if (!cookieString) {
    return parsed;
  }

  const pairs = cookieString.split(";");
  for (const pair of pairs) {
    const trimmed = pair.trim();
    if (!trimmed) {
      continue;
    }
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) {
      continue;
    }
    const name = trimmed.substring(0, eqIndex).trim();
    parsed[name] = trimmed.substring(eqIndex + 1).trim();
  }
  return parsed;
}

// Support passing a single COOKIES env var (full cookie string) for local runs.
// When COOKIES is provided, it is parsed and individual cookie values are extracted.
// Individual env vars (AI_USER, ACCESS_TOKEN, etc.) still take precedence if set.
export const parsedCookies = parseCookieString(__ENV.COOKIES);

export const cookieParams = {
  ai_user: __ENV.AI_USER || parsedCookies["ai_user"],
  ASLBSA: __ENV.ASLBSA || parsedCookies["ASLBSA"],
  ASLBSACORS: __ENV.ASLBSACORS || parsedCookies["ASLBSACORS"],
  "connect.sid": __ENV.CONNECT_SID || parsedCookies["connect.sid"],
  ai_session: __ENV.AI_SESSION || parsedCookies["ai_session"],
  access_token: __ENV.ACCESS_TOKEN || parsedCookies["access_token"],
  refresh_token: __ENV.REFRESH_TOKEN || parsedCookies["refresh_token"],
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

    // Use cookies for authentication
    if (options.cookies) {
      requestConfig = {
        headers: { ...getCommonHeader(), ...(options.headers || {}) },
        cookies: options.cookies,
      };
    } else if (cookieParams.access_token && cookieParams.refresh_token) {
      requestConfig = {
        headers: { ...getCommonHeader(), ...(options.headers || {}) },
        cookies: cookieParams,
      };
    } else {
      console.error("[ERROR] No authentication method available. Provide valid cookies.");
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
      // Perform the HTTP request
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

      // Process response metrics
      const responseTime = response.timings.duration;
      metrics.responseTime.add(responseTime);
      metrics.responseSize.add(response.body ? response.body.length : 0);

      // Handle different status codes (original logic preserved)
      switch (response.status) {
        case 0:
          metrics.timeoutErrors.add(1);
          console.error(
            `[TIMEOUT] ${method} ${url} timed out after ${response.timings.duration.toFixed(0)}ms` +
              (endpoint === "/api/assistants/v2/chat"
                ? ` | assistant_id=${(payload && payload.assistant_id) || "unknown"} | Possible causes: assistant does not exist in this environment, LLM too slow, or timeout too low (current: ${__ENV.TIMEOUT || "default"}ms)`
                : "")
          );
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
        isValidResponse = response.body !== null && response.body.includes("event:");
        if (isValidResponse && debugMode) {
          const events = parseEventStream(response.body);
          console.log(`Received ${events.length} events`);
          if (events.length > 0) {
            console.log("Sample events:", events.slice(0, 3));
          }
        }
      } else {
        isValidResponse = isJson(response.body);
      }

      check(response, {
        "status is 200": (r) => r.status === 200,
        "response is valid": (r) =>
          options.isEventStream ? r.body !== null && r.body.includes("event:") : isJson(r.body),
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

function isJson(body) {
  try {
    JSON.parse(body);
    return true;
  } catch {
    return false;
  }
}
