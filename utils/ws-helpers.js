/**
 * WebSocket helper utilities for VNext protocol tests.
 * Provides helpers for opening connections, sending events, and collecting effects.
 */
import { VNextConstants, VNextTimeouts } from "./vnext-constants.js";

/**
 * Open a WebSocket connection to the VNext Runtime Engine.
 * @param {typeof import('ws').default} WebSocket - The ws module constructor
 * @param {string} baseUrl - VNext RTE base URL (http/https)
 * @param {string} orgId - Organization ID
 * @param {string} sessionId - Session ID
 * @param {string} [affinityCookie] - Optional ACA affinity cookie
 * @returns {Promise<import('ws')>} Opened WebSocket connection
 */
export function openWebSocket(WebSocket, baseUrl, orgId, sessionId, affinityCookie) {
  return new Promise((resolve, reject) => {
    const wsUrl = `${baseUrl.replace(/^http/, "ws")}?orgId=${encodeURIComponent(orgId)}&sessionId=${encodeURIComponent(sessionId)}`;
    const options = affinityCookie ? { headers: { Cookie: affinityCookie } } : {};
    const ws = new WebSocket(wsUrl, options);

    const timer = setTimeout(() => {
      ws.close();
      reject(new Error("WebSocket connect timeout"));
    }, VNextTimeouts.WS_CONNECT_TIMEOUT);

    ws.on("open", () => {
      clearTimeout(timer);
      resolve(ws);
    });
    ws.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

/**
 * Send an event via WebSocket and wait for a specific effect type.
 * @param {import('ws')} ws - WebSocket connection
 * @param {object} event - Event object to send
 * @param {string} expectedType - Effect type to wait for
 * @param {number} [timeoutMs] - Timeout in milliseconds
 * @returns {Promise<object>} The received effect message
 */
export function sendAndWaitForEffect(ws, event, expectedType, timeoutMs = VNextTimeouts.WS_MESSAGE_TIMEOUT) {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      ws.off("message", onMessage);
      ws.off("close", onClose);
      ws.off("error", onError);
    };

    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(`Timeout after ${timeoutMs}ms waiting for "${expectedType}"`));
    }, timeoutMs);

    const onMessage = (data) => {
      let msg;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        return; // skip malformed frames
      }
      if (msg.type === expectedType) {
        cleanup();
        resolve(msg);
      }
    };

    const onClose = (code, reason) => {
      cleanup();
      reject(new Error(`WebSocket closed (${code}) while waiting for "${expectedType}": ${reason}`));
    };

    const onError = (err) => {
      cleanup();
      reject(new Error(`WebSocket error while waiting for "${expectedType}": ${err.message}`));
    };

    ws.on("message", onMessage);
    ws.on("close", onClose);
    ws.on("error", onError);
    ws.send(JSON.stringify(event));
  });
}

/**
 * Collect all effects from WebSocket until a specific type appears.
 * Rejects immediately if effect.error is received.
 * @param {import('ws')} ws - WebSocket connection
 * @param {string} endType - Effect type that signals collection is complete
 * @param {number} [timeoutMs] - Timeout in milliseconds
 * @returns {Promise<object[]>} Array of collected effects
 */
export function collectEffectsUntil(ws, endType, timeoutMs = VNextTimeouts.WS_MESSAGE_TIMEOUT) {
  return new Promise((resolve, reject) => {
    const effects = [];

    const removeAll = () => {
      ws.off("message", onMessage);
      ws.off("close", onClose);
      ws.off("error", onError);
    };

    const timer = setTimeout(() => {
      clearTimeout(timer);
      removeAll();
      const received = effects.map((e) => e.type).join(", ") || "(none)";
      reject(
        new Error(
          `Timeout after ${timeoutMs}ms waiting for "${endType}". Received ${effects.length} effects: [${received}]`
        )
      );
    }, timeoutMs);

    const onMessage = (data) => {
      let msg;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        return; // skip malformed frames
      }
      effects.push(msg);
      if (msg.type === VNextConstants.EFFECTS.ERROR) {
        clearTimeout(timer);
        removeAll();
        reject(new Error(`Server sent error effect: ${JSON.stringify(msg)}`));
        return;
      }
      if (msg.type === endType) {
        clearTimeout(timer);
        removeAll();
        resolve(effects);
      }
    };

    const onClose = (code) => {
      clearTimeout(timer);
      removeAll();
      const received = effects.map((e) => e.type).join(", ") || "(none)";
      reject(new Error(`WebSocket closed (${code}) while waiting for "${endType}". Received: [${received}]`));
    };

    const onError = (err) => {
      clearTimeout(timer);
      removeAll();
      const received = effects.map((e) => e.type).join(", ") || "(none)";
      reject(new Error(`WebSocket error while waiting for "${endType}": ${err.message}. Received: [${received}]`));
    };

    ws.on("message", onMessage);
    ws.on("close", onClose);
    ws.on("error", onError);
  });
}

/**
 * Perform the 3-step VNext session initialization handshake.
 *
 * Step 1: event.channel.ready → effect.channel.input-mode.update
 * Step 2: event.channel.input-mode.updated (send only, no response)
 * Step 3: event.agent-context.update → effect.agent-context.updated
 *
 * @param {import('ws')} ws - WebSocket connection
 * @param {object} agentContext - Agent context config
 * @param {string} agentContext.systemPrompt
 * @param {number} agentContext.temperature
 * @param {number} agentContext.maxTokens
 * @param {Array}  agentContext.tools
 * @param {Array}  agentContext.previousMessages
 * @param {number} [timeoutMs] - Timeout per step
 * @returns {Promise<{inputModeEffect: object, agentContextEffect: object}>}
 */
export async function performSessionHandshake(ws, agentContext, timeoutMs = VNextTimeouts.WS_MESSAGE_TIMEOUT) {
  const { EVENTS, EFFECTS } = VNextConstants;

  // Step 1: channel.ready → effect.channel.input-mode.update
  const inputModeEffect = await sendAndWaitForEffect(
    ws,
    { type: EVENTS.CHANNEL_READY },
    EFFECTS.CHANNEL_INPUT_MODE_UPDATE,
    timeoutMs
  );

  // Step 2: ack input-mode.updated (server passivates, no response)
  ws.send(JSON.stringify({ type: EVENTS.CHANNEL_INPUT_MODE_UPDATED }));

  // Step 3: agent-context.update → effect.agent-context.updated
  const agentContextEffect = await sendAndWaitForEffect(
    ws,
    {
      type: EVENTS.AGENT_CONTEXT_UPDATE,
      systemPrompt: agentContext.systemPrompt,
      temperature: agentContext.temperature,
      maxTokens: agentContext.maxTokens,
      tools: agentContext.tools || [],
      previousMessages: agentContext.previousMessages || [],
    },
    EFFECTS.AGENT_CONTEXT_UPDATED,
    timeoutMs
  );

  return { inputModeEffect, agentContextEffect };
}

/**
 * Send a chat message and collect the full streamed response in a single event loop.
 *
 * Protocol sequence (per VNextStreamHandler / standalone-agent-executor):
 *  1. Send event.media.input.produced
 *  2. Collect stream effects (started → fragments → ended) + effect.llm.usage
 *  3. When effect.media.output.stream.ended arrives, immediately ack with
 *     event.media.output.stream.completed carrying the streamId from stream.started
 *  4. Collect until effect.hint.waiting-for-input (server ready for next input)
 *
 * The ack and the hint listener are managed inside a single handler to eliminate
 * any race condition between sending the ack and attaching the listener.
 *
 * @param {import('ws')} ws - WebSocket connection
 * @param {string} text - Message text to send
 * @param {number} [timeoutMs] - Overall timeout for the full turn
 * @returns {Promise<{effects: object[], text: string}>} All effects and concatenated response text
 */
export function sendMessageAndCollectResponse(ws, text, timeoutMs = VNextTimeouts.RESPONSE_WAIT_TIMEOUT) {
  const { EVENTS, EFFECTS } = VNextConstants;

  return new Promise((resolve, reject) => {
    const effects = [];
    let streamId = null;

    const removeAll = () => {
      streamId = null;
      ws.off("message", onMessage);
      ws.off("close", onClose);
      ws.off("error", onError);
    };

    const timer = setTimeout(() => {
      clearTimeout(timer);
      removeAll();
      const received = effects.map((e) => e.type).join(", ") || "(none)";
      reject(
        new Error(
          `Timeout after ${timeoutMs}ms waiting for "${EFFECTS.LLM_USAGE}". Received ${effects.length} effects: [${received}]`
        )
      );
    }, timeoutMs);

    const onMessage = (data) => {
      let msg;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        return; // skip malformed frames
      }
      effects.push(msg);

      if (msg.type === EFFECTS.ERROR) {
        clearTimeout(timer);
        removeAll();
        reject(new Error(`Server sent error effect: ${JSON.stringify(msg)}`));
        return;
      }

      // Capture streamId from stream.started — this is the authoritative source
      if (msg.type === EFFECTS.MEDIA_OUTPUT_STREAM_STARTED) {
        streamId = msg.streamId;
      }

      // When stream ends, immediately send the ack with the correct streamId.
      // The listener remains attached so hint.waiting-for-input is not missed.
      if (msg.type === EFFECTS.MEDIA_OUTPUT_STREAM_ENDED) {
        ws.send(
          JSON.stringify({
            type: EVENTS.MEDIA_OUTPUT_STREAM_COMPLETED,
            streamId: streamId ?? msg.streamId,
          })
        );
      }

      // effect.llm.usage is the terminal signal — server has finished the turn
      if (msg.type === EFFECTS.LLM_USAGE) {
        clearTimeout(timer);
        removeAll();
        const responseText = effects
          .filter((e) => e.type === EFFECTS.MEDIA_OUTPUT_STREAM_FRAGMENT)
          .map((e) => e.content || e.text || e.fragment || "")
          .join("");
        resolve({ effects, text: responseText });
      }
    };

    const onClose = (code) => {
      clearTimeout(timer);
      removeAll();
      const received = effects.map((e) => e.type).join(", ") || "(none)";
      reject(new Error(`WebSocket closed (${code}) while waiting for response. Received: [${received}]`));
    };

    const onError = (err) => {
      clearTimeout(timer);
      removeAll();
      const received = effects.map((e) => e.type).join(", ") || "(none)";
      reject(new Error(`WebSocket error: ${err.message}. Received: [${received}]`));
    };

    ws.on("message", onMessage);
    ws.on("close", onClose);
    ws.on("error", onError);

    ws.send(
      JSON.stringify({
        type: EVENTS.MEDIA_INPUT_PRODUCED,
        mediaType: "text/plain",
        inputMode: "text",
        content: text,
      })
    );
  });
}
