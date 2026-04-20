/**
 * @module PII Redaction Conversations - Toggle ON — Email Entity
 *
 * Tests email address detection and redaction when the PII toggle is ON.
 * Presidio replaces email addresses inline with REDACTED_EMAIL_ADDRESS tokens
 * in the user message bubble (server-side, no blocking popup).
 *
 * Required environment flag:
 *   ENABLE_DATA_REDACTION_SERVICE=true
 *
 * Automation Stories: IXHS-6644, IXHS-6648
 *
 * Test Cases Covered:
 *  - IXHS-3558: Standard email format is redacted
 *  - IXHS-3559: Email with subdomain is redacted
 *  - IXHS-3560: Email with plus addressing is redacted
 *  - IXHS-3561: Email with numbers in local/domain part is redacted
 *  - IXHS-3641: Invalid email addresses are NOT redacted (malformed format)
 */
import { test } from "../../../../fixtures/base.fixture";
import { shortId, cleanupAssistant } from "../../../../utils/assistant-cleanup-util.js";

test.describe(
  "PII Redaction Conversation - Toggle ON — Email",
  {
    tag: ["@feature=PII-redaction", "@cnxchatRegression", "@cnxchat-pii-redaction"],
    retries: 1,
  },
  () => {
    test.setTimeout(300000);

    let assistantName;

    test.beforeEach(async ({ loginPage, assistantLibrary, header, rightMenu, assert }) => {
      assistantName = `IXHS-PIIOn-${shortId()}`;

      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");

      await assistantLibrary.navigateToLibrary();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();

      const created = await rightMenu.createNewAssistant(
        assistantName,
        "PII redaction test assistant",
        "You are a helpful assistant.",
        "CX",
        "Private",
        "",
        { piiRedactionEnabled: true }
      );
      await assert.assertTrue(created, "Assistant should be created");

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
      "IXHS-3558: PII toggle ON - Standard email format is redacted",
      { tag: ["@IXHS-6644"] },
      async ({ prompt, chatWindow, assert }) => {
        const testEmail = "john.doe@example.com";

        await prompt.fillAndClickSend(`Contact me at ${testEmail}`);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertFalse(
          displayedText.includes(testEmail),
          `Original email "${testEmail}" should not appear — Presidio should have redacted it`
        );
        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "User message bubble should contain a REDACTED token — standard email must be redacted"
        );

        console.log(`✅ IXHS-3558: Standard email redacted by Presidio — displayed text: "${displayedText.trim()}"`);
      }
    );

    test(
      "IXHS-3559: PII toggle ON - Email with subdomain is redacted",
      { tag: ["@IXHS-6644"] },
      async ({ prompt, chatWindow, assert }) => {
        const testEmail = "user@mail.corporate.example.com";

        await prompt.fillAndClickSend(`Contact me at ${testEmail}`);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertFalse(
          displayedText.includes(testEmail),
          `Original email "${testEmail}" should not appear — Presidio should have redacted it`
        );
        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "User message bubble should contain a REDACTED token — subdomain email must be redacted"
        );

        console.log(`✅ IXHS-3559: Subdomain email redacted by Presidio — displayed text: "${displayedText.trim()}"`);
      }
    );

    test(
      "IXHS-3560: PII toggle ON - Email with plus addressing is redacted",
      { tag: ["@IXHS-6644"] },
      async ({ prompt, chatWindow, assert }) => {
        const testEmail = "user+tag@gmail.com";

        await prompt.fillAndClickSend(`Contact me at ${testEmail}`);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertFalse(
          displayedText.includes(testEmail),
          `Original email "${testEmail}" should not appear — Presidio should have redacted it`
        );
        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "User message bubble should contain a REDACTED token — plus-addressed email must be redacted"
        );

        console.log(
          `✅ IXHS-3560: Plus-addressed email redacted by Presidio — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3561: PII toggle ON - Email with numbers in local/domain part is redacted",
      { tag: ["@IXHS-6644", "@IXHS-6648"] },
      async ({ prompt, chatWindow, assert }) => {
        const testEmail = "user123@test456.com";

        await prompt.fillAndClickSend(`Contact me at ${testEmail}`);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertFalse(
          displayedText.includes(testEmail),
          `Original email "${testEmail}" should not appear — Presidio should have redacted it`
        );
        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "User message bubble should contain a REDACTED token — email with numbers must be redacted"
        );

        console.log(
          `✅ IXHS-3561: Email with numbers redacted by Presidio — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3641: PII toggle ON - Invalid email addresses are NOT redacted by Presidio (malformed format)",
      { tag: ["@IXHS-6648"] },
      async ({ prompt, chatWindow, assert }) => {
        // Presidio requires a valid RFC email format; malformed addresses without a proper
        // domain or TLD are not matched and should pass through unchanged
        const invalidEmail1 = "user@.com";
        const invalidEmail2 = "user@domain";

        await prompt.fillAndClickSend(
          `My emails are ${invalidEmail1} and ${invalidEmail2}. Please confirm you received them.`
        );
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes(invalidEmail1),
          `Malformed email "${invalidEmail1}" should still appear — Presidio should not redact invalid email formats`
        );
        await assert.assertTrue(
          displayedText.includes(invalidEmail2),
          `Malformed email "${invalidEmail2}" should still appear — Presidio should not redact invalid email formats`
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "Message should NOT contain a REDACTED token — malformed email addresses must not be redacted"
        );

        console.log(
          `✅ IXHS-3641: Malformed email addresses passed through unchanged — displayed text: "${displayedText.trim()}"`
        );
      }
    );
  }
);
