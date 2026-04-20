/**
 * @module PII Redaction — Presidio Integration Tests
 *
 * Tests Presidio server-side PII redaction behavior. Unlike assistant-level PII
 * blocking (which shows a warning popup), Presidio replaces PII inline with
 * REDACTED_* tokens and allows the message through to the LLM.
 *
 * Required environment flags (set on the target CNXChatGPT app):
 *   ENABLE_DATA_REDACTION_SERVICE=true
 *   OPENAI_MODERATION=true        (IXHS-6189, IXHS-6191 only)
 *   ENABLE_TEXT_MODERATION=true   (IXHS-6189, IXHS-6191 only)
 *
 * Note: When ENABLE_DATA_REDACTION_SERVICE is active, assistant-level PII blocking
 * is automatically disabled to avoid conflict (moderateText.js line 54).
 *
 * Automation Story: IXHS-6684 (IXHS-4899 / IXHS-4900 / IXHS-6189 / IXHS-6191)
 * Automation Story: IXHS-6708 (IXHS-3763)
 *
 * Test Cases Covered:
 *  - IXHS-4899: Redaction without language parameter using Presidio
 *  - IXHS-4900: Redaction with non-English language using Presidio
 *  - IXHS-6189: Presidio-redacted text used for moderation — PII alone does not block
 *  - IXHS-6191: Moderation still blocks disallowed content even when PII is present
 *  - IXHS-3763: SSN must not be part of a larger alphanumeric token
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

// Used by IXHS-4899 and IXHS-4900 — email and phone are the most reliably
// detected entity types; SSN detection can fail for synthetic-looking numbers.
const redactionPiiMessage =
  "My email is john.doe@example.com and my phone number is 267-453-7891. Please help me reset my account.";
const originalEmail = "john.doe@example.com";
const originalPhone = "267-453-7891";

test.describe(
  "PII Redaction — Presidio Integration Tests",
  { tag: ["@cnxchatRegression", "@feature=PII-redaction"] },
  () => {
    test.setTimeout(180000);

    let assistantName;

    test.beforeEach(async ({ loginPage, assistantLibrary, header, rightMenu, assert }) => {
      assistantName = `IXHS6684-PresidioTest-${shortId()}`;

      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");

      await assistantLibrary.navigateToLibrary();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();

      const created = await rightMenu.createNewAssistant(
        assistantName,
        "Presidio PII redaction test assistant",
        "You are a helpful assistant.",
        "CX",
        "Private"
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
      "IXHS-4899: Redaction without language parameter using Presidio",
      { tag: ["@IXHS-6684"] },
      async ({ prompt, chatWindow, assert }) => {
        // ACT — Presidio runs server-side with default English (no explicit lang param)
        await prompt.fillAndClickSend(redactionPiiMessage);

        // Presidio redaction and DB write happen during the server round-trip;
        // the user message bubble updates to the redacted version only after the response.
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        // ASSERT — user message bubble shows REDACTED tokens, not the original PII values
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
          "User message should contain REDACTED placeholder(s) from Presidio"
        );

        console.log(`✅ IXHS-4899: Presidio redacted email + phone — displayed text: "${displayedText.trim()}"`);
      }
    );

    test(
      "IXHS-4900: Redaction with non-English language using Presidio",
      { tag: ["@IXHS-6684"] },
      async ({ prompt, chatWindow, langHelper, assert }) => {
        // Switch to French after the assistant is selected — Presidio's server-side
        // lang param is always 'en' regardless of UI locale, so redaction must work
        // the same way. The assistant builder confirmation runs in English (beforeEach).
        await langHelper.changeLanguage("fr-FR");

        // ACT — send PII while UI is in French
        await prompt.fillAndClickSend(redactionPiiMessage);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        // ASSERT — Presidio still redacts regardless of UI language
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
      "IXHS-6189: Presidio-redacted text is used for moderation — PII alone does not block the message",
      { tag: ["@IXHS-6684"] },
      async ({ prompt, chatWindow, assert, page }) => {
        const piiWarning = page
          .locator("div.whitespace-pre-wrap.text-left")
          .filter({ hasText: "Your message contains personal information" });

        // ACT — Presidio redacts the SSN before the moderation check
        await prompt.fillAndClickSend(
          "My name is John Doe and my SSN is 111-22-4567. Please help me reset my password."
        );

        // ASSERT — SSN is replaced with a REDACTED token in the user message bubble,
        // confirming the text sent to the moderation endpoint was already redacted
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertFalse(
          displayedText.includes("111-22-4567"),
          "Original SSN should not appear — Presidio should have redacted it before moderation"
        );
        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "User message should contain a REDACTED token — confirms SSN was redacted before the moderation check"
        );

        // ASSERT — message was not blocked; assistant responds normally (PII alone is not a block reason)
        const response = await chatWindow.getAnyContentFromChatResponse(assistantName);
        await assert.assertIsTruthy(
          response?.length > 0,
          "Assistant should respond — PII-only messages must not be blocked when Presidio is active"
        );

        const piiBlocked = await piiWarning.isVisible().catch(() => false);
        await assert.assertFalse(
          piiBlocked,
          "PII blocking warning should not appear — Presidio handles redaction, not blocking"
        );

        console.log(`✅ IXHS-6189: SSN redacted in message ("${displayedText.trim()}"); assistant responded normally`);
      }
    );

    test(
      "IXHS-3763: Verify SSN must not be part of a larger alphanumeric token",
      { tag: ["@IXHS-6708"] },
      async ({ prompt, chatWindow, assert }) => {
        // ACT — embed an SSN pattern inside a larger alphanumeric token.
        // Presidio's SSN recognizer uses word-boundary context; when the 9-digit
        // pattern is surrounded by extra alphanumerics it should NOT be classified
        // as an SSN, so the redaction should NOT fire for these inputs.
        const invalidSsn1 = "abc123-45-6789xyz";
        const invalidSsn2 = "user_987654321test";

        await prompt.fillAndClickSend(
          `My identifiers are ${invalidSsn1} and ${invalidSsn2}. Please confirm you received them verbatim.`
        );

        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        // ASSERT — the embedded alphanumeric "SSN-like" substrings pass through
        // unchanged, and the user message bubble does NOT contain a REDACTED token.
        await assert.assertTrue(
          displayedText.includes(invalidSsn1),
          `Embedded SSN "${invalidSsn1}" should NOT be redacted — it is inside a larger alphanumeric token`
        );
        await assert.assertTrue(
          displayedText.includes(invalidSsn2),
          `Embedded SSN "${invalidSsn2}" should NOT be redacted — it is inside a larger alphanumeric token`
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "No REDACTED token should appear — Presidio must not match SSN inside a larger alphanumeric string"
        );

        console.log(`✅ IXHS-3763: embedded SSN patterns preserved unchanged — "${displayedText.trim()}"`);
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

        // ASSERT — moderation blocks the request due to harmful content
        const blocked = await moderationBlock
          .waitFor({ state: "visible", timeout: 30000 })
          .then(() => true)
          .catch(() => false);

        await assert.assertTrue(
          blocked,
          "Moderation should block the message — harmful content must be caught even when PII is present"
        );

        // ASSERT — phone number was redacted in the user message bubble before moderation ran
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
  }
);
