/**
 * @module PII Redaction Conversations - Toggle OFF
 *
 * Tests PII redaction behavior when the PII toggle is OFF. Presidio does not run,
 * so all PII values pass through unchanged — the original values remain visible in the
 * user message bubble and no REDACTED tokens appear.
 *
 * Automation Stories: IXHS-6644, IXHS-6637, IXHS-6648, IXHS-6666
 *
 * Test Cases Covered:
 *  - IXHS-7310 / IXHS-3271 / IXHS-3287: Send PII data — assistant responds normally, no moderation errors; email + SSN remain visible when flag is OFF
 *  - IXHS-3557 / IXHS-3283 / IXHS-3619: Credit card number is NOT redacted; original value preserved in message bubble
 *  - IXHS-3273: SSN is NOT redacted by Presidio; original value preserved in message bubble
 *  - IXHS-3562 / IXHS-3558 / IXHS-3617: Valid email address is NOT redacted; original value preserved in message bubble
 *  - IXHS-3618: Valid phone number is NOT redacted; original value preserved in message bubble
 *
 * @author Sean McLemore
 */
import { test } from "../../../../fixtures/base.fixture";

const shortId = () => `${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 6)}`;

async function cleanupAssistant(page, name) {
  const baseUrl = process.env.CNXCHAT_URL || page.url().split("/").slice(0, 3).join("/");
  const listUrl = `${baseUrl}/api/assistants/v2?endpoint=assistants&order=desc&limit=100`;
  const listResponse = await page.request.get(listUrl);
  if (!listResponse.ok()) {
    return;
  }
  const data = await listResponse.json();
  const match = (data?.data || data || []).find((a) => a.name === name);
  if (!match) {
    return;
  }
  await page.request.delete(`${baseUrl}/api/assistants/v2/${match.id}?endpoint=assistants`);
  console.log(`Cleanup: deleted assistant "${name}"`);
}

const piiMessage = `generate an email using following data:
Name: Ethan Carter
Role: Backend Engineer (Data Pipelines)
Location: Seattle, WA (fictional)
Phone: 415-555-0192
Alt Phone: (917) 555-0106
Email: ethan.carter@example.net
Alt Email: ecarter.data@example.com
US SSN (masked placeholder): 123-22-5644
US SSN (partially masked): 078-05-XXXX
Payment Card (masked placeholder): #### #### #### ####
Payment Card (partially masked): 4111 1111 1111 1111`;

test.describe(
  "PII Redaction Conversation - Toggle OFF",
  {
    tag: ["@feature=PII-redaction", "@cnxchatRegression", "@cnxchat-pii-redaction"],
  },
  () => {
    test.setTimeout(300000);

    let assistantName;

    test.beforeEach(async ({ loginPage, assistantLibrary, header, rightMenu, assert }) => {
      assistantName = `IXHS-PIIOff-${shortId()}`;

      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");

      await assistantLibrary.navigateToLibrary();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();

      const created = await rightMenu.createNewAssistant(
        assistantName,
        "PII redaction conversation test assistant",
        "You are a helpful assistant. Generate professional emails based on the data provided by the user.",
        "CX",
        "Private",
        "",
        {
          piiRedactionEnabled: false,
          piiRedactionOffReason: "Automation: validate PII data can be sent in conversation when toggle is OFF",
        }
      );
      await assert.assertTrue(created, "Confirmation message was not displayed after creating assistant");

      await assistantLibrary.reloadAndSelectAssistant(assistantName);
    });

    test.afterEach(async ({ page }) => {
      try {
        await cleanupAssistant(page, assistantName);
      } catch (e) {
        console.log(`Cleanup failed for "${assistantName}": ${e.message}`);
      }
    });

    test(
      "IXHS-7310 IXHS-3271 IXHS-3287: PII toggle OFF - Send message with PII data and validate assistant responds without errors",
      { tag: ["@IXHS-6644", "@IXHS-6666"] },
      async ({ prompt, chatWindow, assert }) => {
        console.log("Sending PII message to assistant...");
        await prompt.fillAndClickSend(piiMessage);

        // Validate the assistant responds normally (no error/moderation messages)
        const actualContent = await chatWindow.getAnyContentFromChatResponse(assistantName);
        console.log(`Assistant response: ${actualContent?.substring(0, 200)}...`);

        const errorPatterns = /I can't assist with that|I cannot assist with that|flagged|content policy|moderation/i;
        const hasError = errorPatterns.test(actualContent);
        await assert.assertFalse(
          hasError,
          `Assistant returned a moderation/error response instead of generating the email: "${actualContent?.substring(0, 200)}"`
        );

        // Validate the response contains expected email content
        const expectedContentPatterns = /Ethan|Carter|Backend|Seattle|email/i;
        await assert.assertMatchesRegex(
          actualContent,
          expectedContentPatterns,
          "Assistant response did not contain expected PII data in the generated email"
        );

        // ASSERT — user message bubble contains the original PII values (no REDACTED token),
        // confirming Presidio did not run when the pii_redaction flag is OFF
        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes("ethan.carter@example.net"),
          "Original email should still be visible in user bubble — Presidio is inactive when flag is OFF"
        );
        await assert.assertTrue(
          displayedText.includes("123-22-5644"),
          "Original SSN should still be visible in user bubble — Presidio is inactive when flag is OFF"
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "Message should NOT contain a REDACTED token — no Presidio processing when flag is OFF"
        );

        console.log(
          `✅ IXHS-7310 / IXHS-3271 / IXHS-3287: PII data passes through unchanged when flag is OFF — email + SSN remained visible and the assistant responded normally`
        );
      }
    );

    test(
      "IXHS-3557 IXHS-3283 IXHS-3619: PII toggle OFF - Credit card number is NOT redacted; original value preserved in message bubble",
      { tag: ["@IXHS-6644", "@IXHS-6648"] },
      async ({ prompt, chatWindow, assert }) => {
        const originalCard = "4111 1111 1111 1111";

        console.log("Sending credit card message with PII flag OFF...");
        await prompt.fillAndClickSend(`My card number is ${originalCard}. Please confirm you received it.`);

        // Wait for the assistant to respond (message was delivered without being blocked)
        const actualContent = await chatWindow.getAnyContentFromChatResponse(assistantName);
        await assert.assertIsTruthy(actualContent?.length > 0, "Assistant should respond — CC must not be blocked");

        // ASSERT — user message bubble still contains the original card number (no REDACTED token),
        // confirming Presidio did not run when the pii_redaction flag is OFF
        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes(originalCard),
          `Original card "${originalCard}" should still be visible — Presidio is inactive when flag is OFF`
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "Message should NOT contain a REDACTED token — no Presidio processing when flag is OFF"
        );

        console.log(
          `✅ IXHS-3557 / IXHS-3283 / IXHS-3619: Credit card passes through unchanged when flag is OFF — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3273: PII toggle OFF - SSN is not redacted by Presidio; original value preserved in message bubble",
      { tag: ["@IXHS-6637"] },
      async ({ prompt, chatWindow, assert }) => {
        const originalSsn = "555-50-1234";

        console.log("Sending SSN message with PII flag OFF...");
        await prompt.fillAndClickSend(`My SSN is ${originalSsn}. Please confirm you received it.`);

        // Wait for the assistant to respond (message was delivered without being blocked)
        const actualContent = await chatWindow.getAnyContentFromChatResponse(assistantName);
        await assert.assertIsTruthy(actualContent?.length > 0, "Assistant should respond — SSN must not be blocked");

        // ASSERT — user message bubble still contains the original SSN (no REDACTED token),
        // confirming Presidio did not run when the pii_redaction flag is OFF
        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes(originalSsn),
          `Original SSN "${originalSsn}" should still be visible — Presidio is inactive when flag is OFF`
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "Message should NOT contain a REDACTED token — no Presidio processing when flag is OFF"
        );

        console.log(
          `✅ IXHS-3273: SSN passes through unchanged when flag is OFF — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3562 IXHS-3558 IXHS-3617: PII toggle OFF - Valid email address is NOT redacted; original value preserved in message bubble",
      { tag: ["@IXHS-6644", "@IXHS-6648"] },
      async ({ prompt, chatWindow, assert }) => {
        const originalEmail = "john.doe@example.com";

        console.log("Sending email message with PII flag OFF...");
        await prompt.fillAndClickSend(`Please confirm you received the email ${originalEmail}.`);

        // Wait for the assistant to respond (message was delivered without being blocked)
        const actualContent = await chatWindow.getAnyContentFromChatResponse(assistantName);
        await assert.assertIsTruthy(actualContent?.length > 0, "Assistant should respond — email must not be blocked");

        // ASSERT — user message bubble still contains the original email (no REDACTED token),
        // confirming Presidio did not run when the pii_redaction flag is OFF
        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes(originalEmail),
          `Original email "${originalEmail}" should still be visible — Presidio is inactive when flag is OFF`
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "Message should NOT contain a REDACTED token — no Presidio processing when flag is OFF"
        );

        console.log(
          `✅ IXHS-3562 / IXHS-3558 / IXHS-3617 (LLM Gateway): Valid email passes through unchanged when flag is OFF — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3618: PII toggle OFF - Valid phone number is NOT redacted; original value preserved in message bubble",
      { tag: ["@IXHS-6648"] },
      async ({ prompt, chatWindow, assert }) => {
        const originalPhone = "202-555-0198";

        console.log("Sending phone number message with PII flag OFF...");
        await prompt.fillAndClickSend(`Call me at ${originalPhone}. Please confirm you received it.`);

        // Wait for the assistant to respond (message was delivered without being blocked)
        const actualContent = await chatWindow.getAnyContentFromChatResponse(assistantName);
        await assert.assertIsTruthy(
          actualContent?.length > 0,
          "Assistant should respond — phone number must not be blocked when flag is OFF"
        );

        // ASSERT — user message bubble still contains the original phone number (no REDACTED token),
        // confirming Presidio did not run when the pii_redaction flag is OFF
        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes(originalPhone),
          `Original phone "${originalPhone}" should still be visible — Presidio is inactive when flag is OFF`
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "Message should NOT contain a REDACTED token — no Presidio processing when flag is OFF"
        );

        console.log(
          `✅ IXHS-3618: Valid phone number passes through unchanged when flag is OFF — displayed text: "${displayedText.trim()}"`
        );
      }
    );
  }
);
