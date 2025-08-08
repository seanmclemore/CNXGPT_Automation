import { makePostRequest } from "../config/basetest.js";
import { getTestOptions } from "../config/load-test-scenarios.js";
import { createChatPayload, generateRandomId, testMessages } from "../config/utils/chat-utils.js";
import { setup as commonSetup } from "../config/setup.js";

export { commonSetup as setup };

export const options = getTestOptions();

export default function () {
  const messageIndex = Math.floor(Math.random() * testMessages.length);
  const message = testMessages[messageIndex];

  const payload = createChatPayload();
  payload.text = message;
  payload.messageId = generateRandomId();

  makePostRequest("/api/assistants/v2/chat", payload, {
    headers: {
      "Content-Type": "application/json",
    },
    isEventStream: true,
  });
}
