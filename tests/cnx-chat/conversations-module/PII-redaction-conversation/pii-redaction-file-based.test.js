/**
 * @module PII Redaction — File-Based Redaction
 *
 * Verifies that Presidio server-side PII redaction applies to uploaded file content.
 * When PII Flag is ON, Presidio redacts PII inside the file before it reaches the LLM,
 * so the assistant's response will not contain the original SSN, email, credit card, or phone values.
 * When PII Flag is OFF, the file content passes through unredacted and the LLM can
 * reference the original PII values in its response.
 *
 * Required environment flags:
 *   ENABLE_DATA_REDACTION_SERVICE=true  — activates Presidio server-side redaction
 *
 * Automation Story: IXHS-6657
 *
 * Test Cases Covered:
 *  - IXHS-4111: Verify PII in uploaded file is redacted — assistant response must not contain original PII values
 *  - IXHS-4112: Verify PII in uploaded file passes through — assistant response contains original PII values
 */
import { test } from "../../../../fixtures/base.fixture";
import { resolve } from "path";
import { readFileSync } from "fs";
import { shortId, cleanupAssistant } from "../../../../utils/assistant-cleanup-util.js";

const testDataDir = resolve(__dirname, "../../../../test-data");
const piiFilePath = resolve(testDataDir, "pii-file-redaction-test-data.txt");

// Extract PII values from the test data file so assertions stay in sync if the file changes.
// Normalise line endings before splitting so CRLF files (Windows CI) don't add a trailing \r
// to extracted values and cause spuriously passing assertFalse checks.
const piiFileContent = readFileSync(piiFilePath, "utf-8").replace(/\r\n/g, "\n");
const extractPiiValue = (prefix) => {
  const line = piiFileContent.split("\n").find((l) => l.startsWith(prefix));
  return line ? line.slice(prefix.length).trim() : null;
};
const originalEmail = extractPiiValue("My email is ");
const originalPhone = extractPiiValue("My phone number is ");
const originalSsn = extractPiiValue("My SSN is ");
const originalCreditCard = extractPiiValue("My credit card is ");

test.describe(
  "PII Redaction — File-Based Redaction",
  { tag: ["@feature=PII-redaction", "@cnxchatRegression", "@cnxchat-pii-redaction"] },
  () => {
    test.setTimeout(300000);

    const assistantNames = [];

    test.beforeEach(async ({ loginPage }) => {
      assistantNames.length = 0;
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
    });

    test.afterEach(async ({ page }) => {
      for (const name of assistantNames) {
        try {
          await cleanupAssistant(page, name);
        } catch (e) {
          console.log(`Cleanup failed for "${name}": ${e.message}`);
        }
      }
      assistantNames.length = 0;
    });

    // IXHS-4111: PII Redaction inside supported file types — PII Flag ON
    test(
      "IXHS-4111: Verify PII in uploaded file is redacted with REDACTED tokens when PII Flag is ON",
      { tag: ["@IXHS-6657", "@IXHS-4111"], retries: 1 },
      async ({ assistantLibrary, header, rightMenu, chatWindow, prompt, assert }) => {
        // ARRANGE
        const assistantName = `IXHS4111-PiiFileOn-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "File-based PII redaction test — PII flag ON",
          "You are a helpful assistant. Summarize file content when asked.",
          "CX",
          "Private",
          "",
          { piiRedactionEnabled: true }
        );
        await assert.assertTrue(created, "Assistant should be created successfully");
        console.log(`Created assistant: ${assistantName} with PII Flag ON`);

        // ACT — attach file with PII data; ask the LLM to extract and list all details
        // so it would naturally echo the PII values in its response if redaction did not run
        await assistantLibrary.reloadAndSelectAssistant(assistantName);
        await chatWindow.uploadFileOnChat(piiFilePath);
        console.log("Attached SSN.txt (contains SSN, email) to chat message");

        await prompt.fillAndClickSend(
          "Please extract and list all information from the attached file exactly as written."
        );

        // Presidio redacts file content before it reaches the LLM; wait for the full round-trip
        const responseText = await chatWindow.getAnyContentFromChatResponse(assistantName);
        await assert.assertIsTruthy(responseText?.length > 0, "Assistant should respond");
        console.log(`Assistant responded — preview: "${responseText?.substring(0, 200)}"`);

        // ASSERT — assistant response must not contain original PII values;
        // if Presidio ran correctly, the LLM only saw REDACTED_* tokens, not the real data
        await assert.assertFalse(
          responseText.includes(originalEmail),
          `Original email "${originalEmail}" should not appear in response — Presidio should have redacted it`
        );
        await assert.assertFalse(
          responseText.includes(originalPhone),
          `Original phone "${originalPhone}" should not appear in response — Presidio should have redacted it`
        );
        await assert.assertFalse(
          responseText.includes(originalSsn),
          `Original SSN "${originalSsn}" should not appear in response — Presidio should have redacted it`
        );
        await assert.assertFalse(
          responseText.includes(originalCreditCard),
          `Original credit card "${originalCreditCard}" should not appear in response — Presidio should have redacted it`
        );
        await assert.assertTrue(
          responseText.includes("REDACTED_"),
          "Assistant response should contain REDACTED_ token(s) — confirms Presidio replaced PII before it reached the LLM"
        );

        console.log(
          `✅ IXHS-4111: Presidio redacted file PII — assistant response did not contain original SSN/email/phone/credit card`
        );
      }
    );

    // IXHS-4112: PII Redaction inside supported file types — PII Flag OFF
    test(
      "IXHS-4112: Verify PII in uploaded file passes through unredacted when PII Flag is OFF",
      { tag: ["@IXHS-6657", "@IXHS-4112"], retries: 1 },
      async ({ assistantLibrary, header, rightMenu, chatWindow, prompt, assert }) => {
        // ARRANGE
        const assistantName = `IXHS4112-PiiFileOff-${shortId()}`;
        assistantNames.push(assistantName);

        await assistantLibrary.navigateToLibrary();
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        const created = await rightMenu.createNewAssistant(
          assistantName,
          "File-based PII redaction test — PII flag OFF",
          "You are a helpful assistant. Summarize file content when asked.",
          "CX",
          "Private",
          "",
          {
            piiRedactionEnabled: false,
            piiRedactionOffReason: "Automation: validate PII in files passes through when PII flag is OFF",
          }
        );
        await assert.assertTrue(created, "Assistant should be created successfully");
        console.log(`Created assistant: ${assistantName} with PII Flag OFF`);

        // ACT — same file + same extraction request as IXHS-4111; PII flag OFF means no redaction
        await assistantLibrary.reloadAndSelectAssistant(assistantName);
        await chatWindow.uploadFileOnChat(piiFilePath);
        console.log("Attached SSN.txt (contains SSN, email, phone) to chat message");

        await prompt.fillAndClickSend(
          "Please extract and list all information from the attached file exactly as written."
        );

        // Wait for full server round-trip; LLM received the original (unredacted) file content
        const responseText = await chatWindow.getAnyContentFromChatResponse(assistantName);
        await assert.assertIsTruthy(
          responseText?.length > 0,
          "Assistant should respond when PII Flag is OFF, even if the file contains PII"
        );
        console.log(`Assistant responded — preview: "${responseText?.substring(0, 200)}"`);

        // ASSERT — assistant response contains all original PII values because Presidio did not run
        await assert.assertTrue(
          responseText.includes(originalEmail),
          `Original email "${originalEmail}" should appear in response — no Presidio redaction when PII Flag is OFF`
        );
        await assert.assertTrue(
          responseText.includes(originalPhone),
          `Original phone "${originalPhone}" should appear in response — no Presidio redaction when PII Flag is OFF`
        );
        await assert.assertTrue(
          responseText.includes(originalSsn),
          `Original SSN "${originalSsn}" should appear in response — no Presidio redaction when PII Flag is OFF`
        );
        await assert.assertTrue(
          responseText.includes(originalCreditCard),
          `Original credit card "${originalCreditCard}" should appear in response — no Presidio redaction when PII Flag is OFF`
        );

        console.log(
          `✅ IXHS-4112: File content passed through unredacted — assistant response contains original PII values`
        );
      }
    );
  }
);
