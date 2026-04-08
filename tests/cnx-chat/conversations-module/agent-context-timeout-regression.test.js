/**
 * @module Chat Regression - Agent Context Timeout Resilience
 *
 * Automation Story: IXHS-7575 — agent context update timeout graceful handling
 *
 * Test Cases Covered:
 * IXHS-8518: Verify chat message produces a successful AI response
 * IXHS-8519: Verify consecutive messages both produce AI responses
 * IXHS-8520: Verify no error alert is shown after sending a message
 */
import { test } from "../../../fixtures/base.fixture";

const assistant = "Hello";

test.describe(
  "Chat Regression — Agent Context Timeout Resilience",
  { tag: ["@cnxchatRegression", "@feature=conversations", "@IXHS-7575"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test(
      "IXHS-8518: Verify chat message produces a successful AI response",
      { tag: ["@cnxchatSmoke"] },
      async ({ chatWindow, assistantLibrary, prompt, assert }) => {
        await assistantLibrary.selectAssistantFromLibrary(assistant);
        await prompt.enterTextInTextarea("What is 2+2?");
        const response = await chatWindow.getAnyContentFromChatResponse(assistant);

        await assert.assertIsTruthy(response, "Expected a non-empty AI response");
        await assert.assertMatchesRegex(response, /4/, "Expected response to contain '4'");
        await assert.assertElementNotVisible(chatWindow.alertMsg, 5000);
        console.log("✅ IXHS-8518: Chat message produced a successful AI response, no error alert");
      }
    );

    test(
      "IXHS-8519: Verify consecutive messages both produce AI responses",
      {},
      async ({ chatWindow, assistantLibrary, prompt, assert }) => {
        test.setTimeout(120000);

        await assistantLibrary.selectAssistantFromLibrary(assistant);

        // First message
        await prompt.enterTextInTextarea("What is the capital of France?");
        const firstResponse = await chatWindow.getAnyContentFromChatResponse(assistant);
        await assert.assertIsTruthy(firstResponse, "Expected a non-empty first AI response");
        console.log(`AI responded to first message: "${firstResponse.substring(0, 80)}..."`);

        // Track read aloud count — a new button appears per completed response.
        // waitForNthResponseComplete(n) gates on the nth button becoming visible.
        const readAloudCountAfterFirst = await chatWindow.readAloud.count();

        // Second message
        await prompt.enterTextInTextarea("And what is its most famous landmark?");
        await chatWindow.waitForNthResponseComplete(readAloudCountAfterFirst);

        const combinedResponse = await chatWindow.getAnyContentFromChatResponse(assistant);
        await assert.assertIsTruthy(combinedResponse, "Expected a non-empty second AI response");
        await assert.assertElementNotVisible(chatWindow.alertMsg, 5000);
        console.log("✅ IXHS-8519: Both consecutive messages produced AI responses, no error alert");
      }
    );

    test(
      "IXHS-8520: Verify no error alert is shown after sending a message",
      {},
      async ({ chatWindow, assistantLibrary, prompt, assert }) => {
        await assistantLibrary.selectAssistantFromLibrary(assistant);
        await prompt.enterTextInTextarea("What is 2 + 2?");
        const response = await chatWindow.getAnyContentFromChatResponse(assistant);

        await assert.assertIsTruthy(response, "Expected a non-empty AI response");
        await assert.assertElementNotVisible(chatWindow.alertMsg, 5000);
        console.log("✅ IXHS-8520: No error alert shown after sending message");
      }
    );
  }
);
