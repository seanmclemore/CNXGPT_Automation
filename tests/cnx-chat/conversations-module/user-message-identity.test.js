/**
 * Regression test for IXHS-8430:
 * User's icon and name replaced with Assistant's icon and name after receiving response.
 *
 * Root cause: the final SSE event sent by vnextRuntimeEngineService built requestMessage
 * without isCreatedByUser: true. When finalHandler called setMessages with this payload,
 * the user message lost its isCreatedByUser flag and rendered with the assistant icon/name.
 */
import { test } from "../../../fixtures/base.fixture";
import { join } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath, "utf-8"));
const assistant = assistantsData.assistants[0];

test.describe(
  "CNX Chat — User message identity preserved after response",
  { tag: ["@cnxchatRegression", "@feature=chat-conversation"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test(
      "IXHS-8465: User icon and name remain unchanged after receiving assistant response",
      { tag: ["@IXHS-8430", "@IXHS-8465"] },
      async ({ assistantLibrary, prompt, chatWindow, assert }) => {
        await assistantLibrary.selectAssistantFromLibrary(assistant);
        await prompt.enterTextInTextarea('Say "test" and nothing else.');
        await chatWindow.getAnyContentFromChatResponse(assistant);

        // Regression assertion for IXHS-8430:
        // user-message-content must remain visible inside the user message container
        // after the response is received. When the bug is present, isCreatedByUser is
        // stripped from the final SSE payload and this component is replaced by
        // assistant-message-content, causing the user message to render with the
        // assistant's icon and name instead of the user's.
        await assert.assertElementVisible(chatWindow.getUserMessageContent(0));
        console.log("✅ IXHS-8465: User icon and name preserved after first assistant response");
      }
    );

    test(
      "IXHS-8521: User icon and name remain unchanged across a multi-message conversation",
      { tag: ["@IXHS-8430", "@IXHS-8521"] },
      async ({ assistantLibrary, prompt, chatWindow, assert }) => {
        await assistantLibrary.selectAssistantFromLibrary(assistant);

        const messages = [
          'Say "one" and nothing else.',
          'Say "two" and nothing else.',
          'Say "three" and nothing else.',
        ];

        for (const message of messages) {
          await prompt.fillAndClickSend(message);
          await chatWindow.getAnyContentFromChatResponse(assistant);
        }

        // Verify all three user message containers still show user-message-content,
        // not assistant-message-content. The bug could manifest on any turn because
        // the final SSE handler rebuilt requestMessage without isCreatedByUser: true,
        // overwriting the previously correct state for the current user bubble.
        for (let i = 0; i < messages.length; i++) {
          await assert.assertElementVisible(chatWindow.getUserMessageContent(i));
        }
        console.log("✅ IXHS-8521: User icon and name preserved across all 3 messages in conversation");
      }
    );
  }
);
