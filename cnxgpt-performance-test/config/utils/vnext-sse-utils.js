/**
 * Utility helpers for parsing SSE (Server-Sent Events) streams returned by the
 * `/api/assistants/v2/chat` endpoint and extracting latency metrics.
 *
 * The SSE stream emits events like:
 *   event: message
 *   data: {"text":"...", "messageId":"...", ...}
 *
 * For TTFT we look for the FIRST event whose data contains a non-empty `text`
 * field — that marks the moment the model began generating output.
 */

/**
 * Parse a raw SSE body into an array of event objects.
 *
 * @param {string} body - The complete response body from an SSE endpoint.
 * @returns {Array<{type: string, data: object|string, raw: string}>}
 */
export function parseSSEEvents(body) {
  if (!body) {
    return [];
  }

  const events = [];
  // SSE events are separated by double newlines
  const blocks = body.split("\n\n");

  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) {
      continue;
    }

    const lines = trimmed.split("\n");
    const event = { type: "", data: null, raw: trimmed };

    for (const line of lines) {
      if (line.startsWith("event:")) {
        event.type = line.substring(6).trim();
      } else if (line.startsWith("data:")) {
        const raw = line.substring(5).trim();
        try {
          event.data = JSON.parse(raw);
        } catch {
          event.data = raw;
        }
      }
    }

    if (event.type || event.data !== null) {
      events.push(event);
    }
  }

  return events;
}

/**
 * Extract the conversationId and last messageId from the SSE event stream.
 * These are needed to build a warm-start (follow-up) payload.
 *
 * @param {Array} events - Parsed SSE events array from parseSSEEvents().
 * @returns {{ conversationId: string|null, parentMessageId: string|null }}
 */
export function extractConversationContext(events) {
  let conversationId = null;
  let parentMessageId = null;

  for (const evt of events) {
    if (evt.data && typeof evt.data === "object") {
      if (evt.data.conversationId) {
        conversationId = evt.data.conversationId;
      }
      if (evt.data.messageId) {
        parentMessageId = evt.data.messageId;
      }
      // responseMessageId is sometimes used as the assistant's message id
      if (evt.data.responseMessageId) {
        parentMessageId = evt.data.responseMessageId;
      }
    }
  }

  return { conversationId, parentMessageId };
}

/**
 * Count the number of SSE events that carry response text / content.
 * This serves as a rough proxy for "token count" in the stream.
 *
 * @param {Array} events - Parsed SSE events.
 * @returns {number}
 */
export function countContentEvents(events) {
  let count = 0;
  for (const evt of events) {
    if (evt.data && typeof evt.data === "object" && evt.data.text !== undefined && evt.data.text !== "") {
      count++;
    }
  }
  return count;
}
