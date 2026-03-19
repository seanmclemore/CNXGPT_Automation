/**
 * Shared VNext chat request helper.
 *
 * Consolidates the duplicated HTTP POST → SSE parse → metrics collection
 * pattern used across all VNext performance test scripts.
 *
 * Uses the shared cookie/auth handling from basetest.js and SSE parsing
 * from vnext-sse-utils.js, avoiding code duplication.
 */
// eslint-disable-next-line import/no-unresolved
import http from "k6/http";

import { baseUrl, cookieParams, debugMode } from "../basetest.js";
import { getCommonHeader } from "../headers.js";
import { metrics } from "../metrics.js";
import { logResponse } from "./log-response.js";
import { parseSSEEvents, countContentEvents } from "./vnext-sse-utils.js";

/**
 * Send a chat message to the VNext assistants endpoint and return parsed results.
 *
 * @param {object|string} payload - Chat payload object (will be JSON.stringified if object)
 * @param {string}        tag     - Request tag for K6 metrics grouping (e.g. "cold-start", "5vu-chat")
 * @param {object}        [opts]  - Optional overrides
 * @param {string}        [opts.timeout="120s"]  - Request timeout
 * @param {string}        [opts.endpoint="/api/assistants/v2/chat"] - API endpoint path
 * @returns {{ response: object, events: Array, durationMs: number, ttftMs: number, contentTokens: number }}
 */
export function sendVNextChat(payload, tag, opts = {}) {
  const timeout = opts.timeout || "120s";
  const endpoint = opts.endpoint || "/api/assistants/v2/chat";
  // Normalize baseUrl: strip trailing slash to avoid double-slash
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const url = `${normalizedBase}${endpoint}`;

  const requestConfig = {
    headers: {
      ...getCommonHeader(),
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    cookies: cookieParams,
    responseType: "text",
    timeout: timeout,
    tags: { name: tag },
  };

  const body = typeof payload === "string" ? payload : JSON.stringify(payload);
  const response = http.post(url, body, requestConfig);

  const durationMs = response.timings.duration;
  const ttftMs = response.timings.waiting;

  if (debugMode) {
    logResponse(response.status, url, response, debugMode);
  }

  // Track standard framework metrics
  metrics.responseTime.add(durationMs);
  metrics.responseSize.add(response.body ? response.body.length : 0);

  if (response.status === 200) {
    metrics.status200.add(1);
  } else if (response.status >= 500) {
    metrics.serverErrors.add(1);
  }

  // Parse SSE events
  const events = response.status === 200 && response.body ? parseSSEEvents(response.body) : [];
  const contentTokens = countContentEvents(events);

  return { response, events, durationMs, ttftMs, contentTokens };
}

/**
 * Send a chat message using a cookie jar (for long-conversation scripts that
 * need to maintain session state across sequential requests).
 *
 * @param {string} payloadJson - JSON-stringified payload
 * @param {object} jar         - K6 cookie jar
 * @param {string} tag         - Request tag
 * @param {object} [opts]      - Optional overrides (timeout, endpoint)
 * @returns {{ response: object, events: Array, durationMs: number, ttftMs: number, contentTokens: number }}
 */
export function sendVNextChatWithJar(payloadJson, jar, tag, opts = {}) {
  const timeout = opts.timeout || "180s";
  const endpoint = opts.endpoint || "/api/assistants/v2/chat";
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const url = `${normalizedBase}${endpoint}`;

  const headers = {
    ...getCommonHeader(),
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  };

  const response = http.post(url, payloadJson, {
    headers,
    jar,
    timeout,
    tags: { msg_num: tag },
  });

  const durationMs = response.timings.duration;
  const ttftMs = response.timings.waiting;

  // Parse SSE events
  const events = response.status === 200 && response.body ? parseSSEEvents(response.body) : [];
  const contentTokens = countContentEvents(events);

  return { response, events, durationMs, ttftMs, contentTokens };
}

// Re-export commonly used config so VNext scripts only need one import source
export { baseUrl, cookieParams, debugMode } from "../basetest.js";
