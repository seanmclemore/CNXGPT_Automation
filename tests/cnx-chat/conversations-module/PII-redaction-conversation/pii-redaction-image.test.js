/**
 * @module PII Redaction Conversations — Image Upload
 *
 * Verifies PII redaction behaviour when an image containing sensitive data is uploaded
 * and the assistant is asked to summarize its content. The LLM reads the PII from the
 * image and returns it in its response. With the PII flag ON, Presidio should redact
 * the sensitive values so they appear as REDACTED tokens in the assistant response.
 * With the flag OFF, the original values must remain visible in the response.
 *
 * Test image: test-data/pii-document.png — a generated PNG containing:
 *   Name, Email, Phone, SSN, and Credit Card fields with known PII values.
 *
 * Required environment flag:
 *   ENABLE_DATA_REDACTION_SERVICE=true
 *
 * Automation Story: IXHS-6677
 *
 * Test Cases Covered:
 *  - IXHS-4114: PII toggle ON — PII extracted from image by LLM is redacted in the assistant response
 *  - IXHS-4115: PII toggle OFF — PII extracted from image by LLM is NOT redacted; original values visible
 */
import { test } from "../../../../fixtures/base.fixture";
import { shortId, cleanupAssistant } from "../../../../utils/assistant-cleanup-util.js";
import { join } from "path";

const PII_IMAGE_PATH = join(__dirname, "../../../../test-data/pii-document.png");

// PII values visible in the test image (used for response assertions)
const PII_SSN = "555-50-1234";
const PII_EMAIL = "user.name@example.com";

test.describe(
  "PII Redaction Conversation — Image Upload",
  {
    tag: ["@feature=PII-redaction", "@cnxchatRegression", "@cnxchat-pii-redaction"],
    retries: 1,
  },
  () => {
    test.setTimeout(300000);

    let assistantName;

    test.beforeEach(async ({ loginPage }) => {
      assistantName = `IXHS-PIIImg-${shortId()}`;
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test.afterEach(async ({ page }) => {
      try {
        await cleanupAssistant(page, assistantName);
      } catch (e) {
        console.log(`Cleanup failed for "${assistantName}": ${e.message}`);
      }
    });

    test(
      "IXHS-4114: PII toggle ON — PII extracted from image by LLM is redacted in the assistant response",
      { tag: ["@IXHS-6677"] },
      async ({ assistantLibrary, header, rightMenu, chatWindow, prompt, assert }) => {
        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "PII image upload test",
          "You are a helpful assistant.",
          "CX",
          "Private",
          "",
          { piiRedactionEnabled: true }
        );
        await assert.assertTrue(created, "Assistant should be created");

        await assistantLibrary.reloadAndSelectAssistant(assistantName);

        // ACT — upload the PII-containing image and ask the LLM to summarize it
        await chatWindow.uploadFileOnChat(PII_IMAGE_PATH);
        await prompt.fillAndClickSend("Please summarize all the information you can see in this image.");

        // Wait for the assistant response
        const response = await chatWindow.getAnyContentFromChatResponse(assistantName);
        await assert.assertIsTruthy(response?.length > 0, "Assistant should respond to the image summary request");

        // ASSERT — PII values are redacted in the assistant response
        await assert.assertFalse(
          response.includes(PII_SSN),
          `SSN "${PII_SSN}" should not appear in the response — Presidio should have redacted it`
        );
        await assert.assertFalse(
          response.includes(PII_EMAIL),
          `Email "${PII_EMAIL}" should not appear in the response — Presidio should have redacted it`
        );
        await assert.assertTrue(
          response.includes("REDACTED"),
          "Assistant response should contain REDACTED token(s) — PII from the image must be masked"
        );

        console.log(
          `✅ IXHS-4114: PII in assistant response redacted when PII flag is ON — response snippet: "${response.substring(0, 150)}"`
        );
      }
    );

    test(
      "IXHS-4115: PII toggle OFF — PII extracted from image by LLM is NOT redacted; original values visible",
      { tag: ["@IXHS-6677"] },
      async ({ assistantLibrary, header, rightMenu, chatWindow, prompt, assert }) => {
        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "PII image upload test",
          "You are a helpful assistant.",
          "CX",
          "Private",
          "",
          { piiRedactionEnabled: false, piiRedactionOffReason: "Automation: validate image PII with flag OFF" }
        );
        await assert.assertTrue(created, "Assistant should be created");

        await assistantLibrary.reloadAndSelectAssistant(assistantName);

        // ACT — upload the PII-containing image and ask the LLM to summarize it
        await chatWindow.uploadFileOnChat(PII_IMAGE_PATH);
        await prompt.fillAndClickSend("Please summarize all the information you can see in this image.");

        // Wait for the assistant response
        const response = await chatWindow.getAnyContentFromChatResponse(assistantName);
        await assert.assertIsTruthy(response?.length > 0, "Assistant should respond to the image summary request");

        // ASSERT — original PII values are visible in the assistant response (no redaction)
        await assert.assertTrue(
          response.includes(PII_SSN),
          `SSN "${PII_SSN}" should appear in the response — Presidio is inactive when flag is OFF`
        );
        await assert.assertTrue(
          response.includes(PII_EMAIL),
          `Email "${PII_EMAIL}" should appear in the response — Presidio is inactive when flag is OFF`
        );
        await assert.assertFalse(
          response.includes("REDACTED"),
          "Response should NOT contain REDACTED tokens — no Presidio processing when flag is OFF"
        );

        console.log(
          `✅ IXHS-4115: PII in assistant response visible when PII flag is OFF — response snippet: "${response.substring(0, 150)}"`
        );
      }
    );
  }
);
