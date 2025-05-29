/**
 * Creates a standardized chat request payload object
 * @returns {Object} Chat payload with default values
 * @returns {string} payload.text - The message text
 * @returns {string} payload.sender - The sender identifier
 * @returns {boolean} payload.isCreatedByUser - Flag indicating if message was created by user
 * @returns {string} payload.parentMessageId - UUID of parent message
 * @returns {string} payload.messageId - Randomly generated UUID
 * @returns {boolean} payload.error - Error status flag
 * @returns {string} payload.model - AI model identifier
 * @returns {string} payload.assistant_id - OpenAI assistant ID
 * @returns {string} payload.endpoint - API endpoint identifier
 * @returns {boolean} payload.isContinued - Continuation flag
 */
export function createChatPayload() {
  return {
    text: "1+1",
    sender: "User",
    isCreatedByUser: true,
    parentMessageId: "00000000-0000-0000-0000-000000000000",
    messageId: generateRandomId(),
    error: false,
    model: "gpt-4o",
    assistant_id: "asst_xQQAXZtPzvoRixOc5nKB9DTr",
    endpoint: "assistants",
    isContinued: false,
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
