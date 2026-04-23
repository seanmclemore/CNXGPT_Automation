/**
 * VNext Runtime Engine constants for WebSocket protocol, timeouts, and selectors.
 * Mirrors the VNextConstants from the server codebase.
 */

/**
 * VNext WebSocket protocol event/effect types.
 */
export const VNextConstants = Object.freeze({
  // Events sent TO VNext Runtime Engine (client → server)
  EVENTS: Object.freeze({
    CHANNEL_READY: "event.channel.ready",
    CHANNEL_INPUT_MODE_UPDATED: "event.channel.input-mode.updated",
    CHANNEL_CLOSED: "event.channel.closed",
    AGENT_CONTEXT_UPDATE: "event.agent-context.update",
    MEDIA_INPUT_PRODUCED: "event.media.input.produced",
    MEDIA_OUTPUT_STREAM_COMPLETED: "event.media.output.stream.completed",
    TOOL_CALLS_COMPLETED: "event.tool-calls.completed",
  }),

  // Effects received FROM VNext Runtime Engine (server → client)
  EFFECTS: Object.freeze({
    CHANNEL_INPUT_MODE_UPDATE: "effect.channel.input-mode.update",
    AGENT_CONTEXT_UPDATED: "effect.agent-context.updated",
    MEDIA_OUTPUT_STREAM_STARTED: "effect.media.output.stream.started",
    MEDIA_OUTPUT_STREAM_FRAGMENT: "effect.media.output.stream.fragment-produced",
    MEDIA_OUTPUT_STREAM_ENDED: "effect.media.output.stream.ended",
    HINT_WAITING_FOR_INPUT: "effect.hint.waiting-for-input",
    TOOL_CALLS_REQUESTED: "effect.tool-calls.requested",
    LLM_USAGE: "effect.llm.usage",
    ERROR: "effect.error",
  }),

  STATES: Object.freeze({
    CONNECTING: "connecting",
    READY: "ready",
    ERROR: "error",
    CLOSED: "closed",
  }),
});

/**
 * VNext RTE REST API endpoint paths (direct container access).
 */
export const VNextRTEEndpoints = Object.freeze({
  sessions: {
    create: (orgId) => `/v1/orgs/${orgId}/sessions`,
    get: (orgId, sessionId) => `/v1/orgs/${orgId}/sessions/${sessionId}`,
    delete: (orgId, sessionId) => `/v1/orgs/${orgId}/sessions/${sessionId}`,
  },
});

/**
 * Default timeout values for VNext tests.
 */
export const VNextTimeouts = Object.freeze({
  STREAM_TIMEOUT: 120_000,
  CHAT_TIMEOUT: 90_000,
  WS_CONNECT_TIMEOUT: 10_000,
  WS_MESSAGE_TIMEOUT: 30_000,
  PAGE_LOAD_TIMEOUT: 10_000,
  RESPONSE_WAIT_TIMEOUT: 60_000,
});

/**
 * data-testid selectors for VNext UI elements.
 */
export const VNextSelectors = Object.freeze({
  TEXT_INPUT: "text-input",
  SUBMIT_BUTTON: "send-button",
  STOP_BUTTON: "send-button", // Stop button uses aria-label, not data-testid; kept for compat
  ASSISTANT_MESSAGE: "assistant-message-content",
  USER_MESSAGE: "user-message-content",
  MODEL_SELECT_DROPDOWN: "model-select-dropdown",
  CREATE_ASSISTANT_BUTTON: "create-assistant-button",
  ASSISTANT_CARD_EDIT: "assistant-card-edit-menu-item",
  ASSISTANT_NAME_INPUT: "assistant-name-input",
  CREATE_SAVE_BUTTON: "create-save-button",
  CREATE_CANCEL_BUTTON: "create-cancel-button",
  RIGHT_NAV_TOGGLE: "right-nav-toggle",
  NEW_CHAT_BUTTON: "new-conversation-button",
  NEW_CONVERSATION_MENU: "new-conversation-menu",
  CONVO_ICON: "convo-icon",
  NAV_USER: "nav-user",
});

/**
 * Named model identifiers (API values) for use in VNext tests.
 * These are the raw values sent to the API — not the display names shown in the UI.
 * Use VNextModelLabels when matching text in Playwright UI assertions.
 */
export const VNextModels = Object.freeze({
  GPT_4O: "gpt-4o",
  GPT_54: "gpt-5.4",
  GPT_5: "gpt-5",
  CLAUDE_HAIKU_45: "claude-haiku-4-5",
  CLAUDE_SONNET_45: "claude-sonnet-4-5",
  CLAUDE_OPUS_45: "claude-opus-4-5",
  CLAUDE_SONNET_46: "claude-sonnet-4-6",
  CLAUDE_OPUS_46: "claude-opus-4-6",
  // Legacy aliases — kept for backward compatibility with existing tests
  CLAUDE: "claude-sonnet-4-5",
  GPT: "gpt-5.4",
});

/**
 * Human-readable display names for VNext models as shown in the UI dropdown.
 * Use these constants for Playwright text matching (getByText, toContainText)
 * instead of the raw API values in VNextModels.
 */
export const VNextModelLabels = Object.freeze({
  GPT_4O: "GPT-4o",
  GPT_54: "GPT-5.4",
  GPT_5: "GPT-5",
  CLAUDE_HAIKU_45: "Claude Haiku 4.5",
  CLAUDE_SONNET_45: "Claude Sonnet 4.5",
  CLAUDE_OPUS_45: "Claude Opus 4.5",
  CLAUDE_SONNET_46: "Claude Sonnet 4.6",
  CLAUDE_OPUS_46: "Claude Opus 4.6",
});

/**
 * Null UUID used as parentMessageId for the first message in a conversation thread.
 */
export const NULL_UUID = "00000000-0000-0000-0000-000000000000";
