/**
 * SSE (Server-Sent Events) parser utility for VNext chat responses.
 * Parses raw SSE response bodies into structured event objects.
 */

/**
 * Parse SSE events from a raw response body string.
 * @param {string} body - Raw SSE response body
 * @returns {Array<{event?: string, data: any}>} Parsed events
 */
export function parseSSEEvents(body) {
  const events = [];
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  let currentEvent;

  for (const line of lines) {
    if (line.startsWith("event:")) {
      currentEvent = line.slice(6).trim();
    } else if (line.startsWith("data:")) {
      const raw = line.slice(5).trim();
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        data = raw;
      }
      events.push({ event: currentEvent, data });
      currentEvent = undefined;
    }
  }
  return events;
}

/**
 * Find the sync event from parsed SSE events.
 * @param {Array<{data: any}>} events
 * @returns {object|undefined}
 */
export function findSyncEvent(events) {
  return events.find((e) => e.data?.sync === true);
}

/**
 * Find the final event from parsed SSE events.
 * @param {Array<{data: any}>} events
 * @returns {object|undefined}
 */
export function findFinalEvent(events) {
  return events.find((e) => e.data?.final === true);
}

/**
 * Find the error event from parsed SSE events.
 * @param {Array<{data: any}>} events
 * @returns {object|undefined}
 */
export function findErrorEvent(events) {
  return events.find((e) => !!e.data?.error);
}

/**
 * Extract the streamed text content from SSE progress events.
 * @param {Array<{data: any}>} events
 * @returns {string} Last text from progress events
 */
export function extractStreamedText(events) {
  return (
    events
      .filter((e) => e.data?.text && !e.data?.sync && !e.data?.final)
      .map((e) => e.data.text)
      .pop() || ""
  );
}

/**
 * Extract the conversationId from a sync event.
 * @param {Array<{data: any}>} events
 * @returns {string|undefined}
 */
export function extractConversationId(events) {
  const sync = findSyncEvent(events);
  return sync?.data?.conversationId;
}

/**
 * Extract the thread_id (VNext sessionId) from a sync event.
 * @param {Array<{data: any}>} events
 * @returns {string|undefined}
 */
export function extractThreadId(events) {
  const sync = findSyncEvent(events);
  return sync?.data?.responseMessage?.thread_id;
}
