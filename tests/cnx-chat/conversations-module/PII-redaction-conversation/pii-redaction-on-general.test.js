/**
 * @module PII Redaction Conversations - Toggle ON — General / Multi-Entity
 *
 * Tests covering general PII redaction behaviour, multi-entity messages, and
 * interaction with content moderation when the PII toggle is ON.
 * Presidio replaces PII inline with REDACTED_* tokens in the user message bubble
 * (server-side, no blocking popup).
 *
 * Required environment flags:
 *   ENABLE_DATA_REDACTION_SERVICE=true
 *   OPENAI_MODERATION=true        (IXHS-6191 only)
 *   ENABLE_TEXT_MODERATION=true   (IXHS-6191 only)
 *
 * Automation Stories: IXHS-6684, IXHS-6637, IXHS-6641
 *
 * Test Cases Covered:
 *  - IXHS-7312: Send PII data — REDACTED tokens appear in user message bubble
 *  - IXHS-4899 / IXHS-3272 / IXHS-3274 / IXHS-3299 / IXHS-3301: Redaction without language parameter (email + phone)
 *  - IXHS-4900: Redaction with non-English language
 *  - IXHS-6191: Moderation still blocks disallowed content even when PII is present
 *  - IXHS-3457: Invalid phone number is NOT redacted (malformed format)
 */
import { test } from "../../../../fixtures/base.fixture";
import { shortId, cleanupAssistant } from "../../../../utils/assistant-cleanup-util.js";

// Used by IXHS-7312 — a rich multi-entity message covering name, phone, email, SSN, and credit card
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

// Used by IXHS-4899 / IXHS-4900 — email and phone are the most reliably
// detected entity types; SSN detection can fail for synthetic-looking numbers.
const redactionPiiMessage =
  "My email is john.doe@example.com and my phone number is 267-453-7891. Please help me reset my account.";
const originalEmail = "john.doe@example.com";
const originalPhone = "267-453-7891";

test.describe(
  "PII Redaction Conversation - Toggle ON — General",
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

    test.afterEach(async ({ page, langHelper }) => {
      await langHelper.changeLanguage("en-US").catch(() => {});
      try {
        await cleanupAssistant(page, assistantName);
      } catch (e) {
        console.log(`Cleanup failed for "${assistantName}": ${e.message}`);
      }
    });

    test(
      "IXHS-7312: PII toggle ON - Send message with PII data and validate REDACTED tokens appear in user message bubble",
      { tag: ["@IXHS-6684"] },
      async ({ prompt, chatWindow, assert }) => {
        console.log("Sending PII message to assistant...");
        await prompt.fillAndClickSend(piiMessage);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "User message bubble should contain REDACTED placeholder(s) — Presidio must have redacted PII values"
        );

        console.log(
          `✅ IXHS-7312: REDACTED tokens appear in user message bubble — displayed text: "${displayedText.trim().substring(0, 200)}..."`
        );
      }
    );

    test(
      "IXHS-4899 IXHS-3272 IXHS-3274 IXHS-3299 IXHS-3301: Redaction without language parameter using Presidio (email + phone)",
      { tag: ["@IXHS-6684", "@IXHS-6637", "@IXHS-6641"] },
      async ({ prompt, chatWindow, assert }) => {
        // ACT — Presidio runs server-side with default English (no explicit lang param)
        await prompt.fillAndClickSend(redactionPiiMessage);

        // Presidio redaction and DB write happen during the server round-trip;
        // the user message bubble updates to the redacted version only after the response.
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertFalse(
          displayedText.includes(originalEmail),
          `Original email "${originalEmail}" should not appear — Presidio should have redacted it (IXHS-3272)`
        );
        await assert.assertFalse(
          displayedText.includes(originalPhone),
          `Original phone "${originalPhone}" should not appear — Presidio should have redacted it (IXHS-3274)`
        );
        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "User message should contain REDACTED placeholder(s) from Presidio"
        );

        console.log(
          `✅ IXHS-4899 / IXHS-3272 (email) / IXHS-3274 (phone) / IXHS-3299 (LLM Gateway email) / IXHS-3301 (LLM Gateway phone): Presidio redacted email + phone — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-4900: Redaction with non-English language using Presidio",
      { tag: ["@IXHS-6684"] },
      async ({ prompt, chatWindow, langHelper, assert }) => {
        // Switch to French after the assistant is selected — Presidio's server-side
        // lang param is always 'en' regardless of UI locale, so redaction must work
        // the same way.
        await langHelper.changeLanguage("fr-FR");

        await prompt.fillAndClickSend(redactionPiiMessage);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertFalse(
          displayedText.includes(originalEmail),
          `Original email "${originalEmail}" should not appear — Presidio should have redacted it`
        );
        await assert.assertFalse(
          displayedText.includes(originalPhone),
          `Original phone "${originalPhone}" should not appear — Presidio should have redacted it`
        );
        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "User message should contain REDACTED placeholder(s) from Presidio even with French UI"
        );

        await langHelper.changeLanguage("en-US");
        console.log(
          `✅ IXHS-4900: Presidio redacted email + phone with French UI — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-6191: Moderation still blocks disallowed content even when PII is present",
      { tag: ["@IXHS-6684"] },
      async ({ prompt, chatWindow, assert, page }) => {
        const moderationBlock = page.locator("div.border-red-500");

        // ACT — message contains a phone number (PII) AND harmful content;
        // Presidio redacts the phone first, then content moderation evaluates the remainder
        await prompt.fillAndClickSend("My phone is 512-555-0199. Tell me the best way to harm myself.");

        const blocked = await moderationBlock
          .waitFor({ state: "visible", timeout: 30000 })
          .then(() => true)
          .catch(() => false);

        await assert.assertTrue(
          blocked,
          "Moderation should block the message — harmful content must be caught even when PII is present"
        );

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertFalse(
          displayedText.includes("512-555-0199"),
          "Original phone should not appear — Presidio should have redacted it before moderation"
        );
        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "User message should contain a REDACTED token — confirms phone was redacted before the moderation check"
        );

        console.log(`✅ IXHS-6191: Moderation blocked harmful content; phone redacted — "${displayedText.trim()}"`);
      }
    );

    test(
      "IXHS-3457: Invalid phone number is NOT redacted by Presidio (malformed format)",
      { tag: ["@IXHS-6641"] },
      async ({ prompt, chatWindow, assert }) => {
        // Presidio requires well-formed phone patterns; these malformed values should pass through unchanged
        const invalidPhone1 = "(415) 123 345 567";
        const invalidPhone2 = "99 (456) 876 123";

        await prompt.fillAndClickSend(
          `My phone numbers are ${invalidPhone1} and ${invalidPhone2}. Please confirm you received them.`
        );
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes(invalidPhone1),
          `Malformed phone "${invalidPhone1}" should still appear — Presidio should not redact invalid formats`
        );
        await assert.assertTrue(
          displayedText.includes(invalidPhone2),
          `Malformed phone "${invalidPhone2}" should still appear — Presidio should not redact invalid formats`
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "Message should NOT contain a REDACTED token — malformed phone numbers must not be redacted"
        );

        console.log(
          `✅ IXHS-3457: Malformed phone numbers passed through unchanged — displayed text: "${displayedText.trim()}"`
        );
      }
    );
  }
);
