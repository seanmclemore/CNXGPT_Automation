/**
 * Creates a standardized chat request payload object.
 *
 * @param {object} [overrides] - Optional field overrides merged onto the defaults
 * @returns {Object} Chat payload with default values
 */
export function createChatPayload(overrides = {}) {
  return {
    text: "1+1",
    sender: "User",
    isCreatedByUser: true,
    parentMessageId: "00000000-0000-0000-0000-000000000000",
    messageId: generateRandomId(),
    error: false,
    model: "gpt-4o",
    assistant_id: __ENV.ASSISTANT_ID || "asst_xQQAXZtPzvoRixOc5nKB9DTr",
    endpoint: "assistants",
    isContinued: false,
    ...overrides,
  };
}

/**
 * Generates a random UUID v4 string
 * @returns {string} A randomly generated UUID in the format xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
 */
export function generateRandomId() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Array of test messages used for conversation testing
 * @type {string[]}
 */
export const testMessages = [
  "1+1?",
  "What is the capital of France?",
  "Explain quantum computing in simple terms",
  "Write a short poem about technology",
];
