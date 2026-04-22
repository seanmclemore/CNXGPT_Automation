// eslint-disable-next-line import/no-unresolved
import { sleep } from "k6";
import { makeGetRequest, makePostRequest } from "../config/basetest.js";
import { getTestOptions } from "../config/load-test-scenarios.js";
import { setup as commonSetup } from "../config/setup.js";
import { createChatPayload, testMessages } from "../config/utils/chat-utils.js";

export { commonSetup as setup };

export const options = getTestOptions();

/**
 * Simulates a realistic user journey through the chat application:
 *   1. Browse available assistants
 *   2. Load conversation history
 *   3. Read messages from the most recent conversation
 *   4. Send a new chat message
 *
 * Think time (sleep) between steps mirrors real user behaviour.
 * Recommended scenario: loadTest or stressTest with 50–200 VUs.
 */
export default function () {
  // Step 1: Browse available assistants (user picks one to chat with)
  makeGetRequest("/api/assistants/v2?endpoint=assistants");
  sleep(2);

  // Step 2: Load conversation history (left panel loads)
  const convosResponse = makeGetRequest("/api/convos");
  sleep(2);

  // Step 3: Open most recent conversation and read its messages
  try {
    const body = JSON.parse(convosResponse.body);
    if (body && body.conversations && body.conversations.length > 0) {
      const conversationId = body.conversations[0].conversationId;
      makeGetRequest(`/api/messages/${conversationId}?pageNumber=1`);
      sleep(3);
    }
  } catch {
    // No existing conversations or parse error — skip to chat
  }

  // Step 4: Send a chat message (user types and submits)
  const message = testMessages[Math.floor(Math.random() * testMessages.length)];
  makePostRequest("/api/assistants/v2/chat", createChatPayload({ text: message }), {
    headers: { "Content-Type": "application/json" },
    isEventStream: true,
  });

  // Step 5: Simulate user reading the LLM response before typing again
  sleep(30);
}
