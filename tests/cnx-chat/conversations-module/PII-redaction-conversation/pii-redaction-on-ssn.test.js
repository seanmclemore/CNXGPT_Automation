/**
 * @module PII Redaction Conversations - Toggle ON — SSN Entity
 *
 * Tests US Social Security Number detection and redaction when the PII toggle is ON.
 * Presidio replaces SSNs inline with REDACTED_US_SSN tokens in the user message
 * bubble (server-side, no blocking popup).
 *
 * Required environment flags:
 *   ENABLE_DATA_REDACTION_SERVICE=true
 *   OPENAI_MODERATION=true        (IXHS-6189 only)
 *   ENABLE_TEXT_MODERATION=true   (IXHS-6189 only)
 *
 * Automation Stories: IXHS-6684, IXHS-6637, IXHS-6644, IXHS-6641, IXHS-6673
 *
 * Test Cases Covered:
 *  - IXHS-6189 / IXHS-3279 / IXHS-3298: Presidio redacts SSN — PII alone does not block the message
 *  - IXHS-3523: SSN with space separators is redacted
 *  - IXHS-3524: Invalid SSN starting with 000 is NOT redacted
 *  - IXHS-3458: Invalid SSN is NOT redacted (malformed format)
 *  - IXHS-3763: SSN must not be part of a larger alphanumeric token
 *  - IXHS-3764: SSN-like pattern NOT redacted when a letter, digit, or underscore is immediately before it
 *  - IXHS-3765: SSN-like pattern NOT redacted when a letter, digit, or underscore is immediately after it
 *  - IXHS-3766: Plain 9-digit number without separators IS redacted as SSN
 *  - IXHS-3767: SSN-like pattern IS redacted when it appears after a digit + hyphen sequence
 */
import { test } from "../../../../fixtures/base.fixture";
import { shortId, cleanupAssistant } from "../../../../utils/assistant-cleanup-util.js";

test.describe(
  "PII Redaction Conversation - Toggle ON — SSN",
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
      "IXHS-6189 IXHS-3279 IXHS-3298: Presidio redacts SSN — PII alone does not block the message",
      { tag: ["@IXHS-6684", "@IXHS-6637"] },
      async ({ prompt, chatWindow, assert }) => {
        // ACT — Presidio redacts the SSN before the moderation check
        await prompt.fillAndClickSend(
          "My name is John Doe and my SSN is 111-22-4567. Please help me reset my password."
        );

        // ASSERT — SSN is replaced with a REDACTED token in the user message bubble;
        // capture the response here so we can also assert the assistant replied normally
        const response = await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertFalse(
          displayedText.includes("111-22-4567"),
          "Original SSN should not appear — Presidio should have redacted it"
        );
        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "User message should contain a REDACTED token — confirms SSN was redacted before the moderation check"
        );

        // ASSERT — message was not blocked; assistant responds normally (PII alone is not a block reason)
        await assert.assertIsTruthy(
          response?.length > 0,
          "Assistant should respond — PII-only messages must not be blocked when Presidio is active"
        );

        console.log(
          `✅ IXHS-6189 / IXHS-3279 / IXHS-3298 (SSN): SSN redacted in message ("${displayedText.trim()}"); assistant responded normally`
        );
      }
    );

    test(
      "IXHS-3523: SSN with space separators is redacted by Presidio when pii_redaction flag is ON",
      { tag: ["@IXHS-6644"] },
      async ({ prompt, chatWindow, assert }) => {
        // Presidio recognises SSNs with space separators (e.g. NNN NN NNNN) as well as the standard dash format
        const originalSsn = "225 56 7899";

        await prompt.fillAndClickSend(`My SSN is ${originalSsn}. Please confirm you received it.`);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertFalse(
          displayedText.includes(originalSsn),
          `Original SSN "${originalSsn}" should not appear — Presidio should redact space-separated SSNs`
        );
        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "User message should contain a REDACTED token — space-separated SSN must be detected and redacted"
        );

        console.log(
          `✅ IXHS-3523: Space-separated SSN redacted by Presidio — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3524: Invalid SSN starting with 000 is NOT redacted by Presidio",
      { tag: ["@IXHS-6644"] },
      async ({ prompt, chatWindow, assert }) => {
        // Presidio excludes SSNs starting with 000 as they are not valid US SSNs
        const invalidSsn = "000-12-4567";

        await prompt.fillAndClickSend(`The number is ${invalidSsn}. Please confirm you received it.`);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes(invalidSsn),
          `SSN "${invalidSsn}" should still appear — 000 prefix is invalid and must not be redacted`
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "Message should NOT contain a REDACTED token — SSNs starting with 000 are not valid and must not be redacted"
        );

        console.log(
          `✅ IXHS-3524: SSN with 000 prefix passed through unchanged — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3458: Invalid SSN is NOT redacted by Presidio (malformed format)",
      { tag: ["@IXHS-6641"] },
      async ({ prompt, chatWindow, assert }) => {
        // Presidio requires the standard NNN-NN-NNNN SSN pattern; these malformed values should pass through unchanged
        const invalidSsn1 = "12-345-2345";
        const invalidSsn2 = "1 234 3456";

        await prompt.fillAndClickSend(
          `My SSNs are ${invalidSsn1} and ${invalidSsn2}. Please confirm you received them.`
        );
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes(invalidSsn1),
          `Malformed SSN "${invalidSsn1}" should still appear — Presidio should not redact invalid formats`
        );
        await assert.assertTrue(
          displayedText.includes(invalidSsn2),
          `Malformed SSN "${invalidSsn2}" should still appear — Presidio should not redact invalid formats`
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "Message should NOT contain a REDACTED token — malformed SSNs must not be redacted"
        );

        console.log(
          `✅ IXHS-3458: Malformed SSNs passed through unchanged — displayed text: "${displayedText.trim()}"`
        );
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
      "IXHS-3764: SSN-like pattern is NOT redacted when a letter, digit, or underscore is immediately before it",
      { tag: ["@IXHS-6673"] },
      async ({ prompt, chatWindow, assert }) => {
        // Presidio uses word-boundary anchors — a non-separator character directly before the
        // NNN-NN-NNNN pattern prevents it from being classified as a standalone SSN.
        const withLetterBefore = "a555-50-1234";
        const withDigitBefore = "11555-50-1234";
        const withUnderscoreBefore = "_555-50-1234";

        await prompt.fillAndClickSend(
          `My IDs are ${withLetterBefore}, ${withDigitBefore}, and ${withUnderscoreBefore}. Please confirm you received them.`
        );
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes(withLetterBefore),
          `"${withLetterBefore}" (letter before) should pass through — boundary character suppresses SSN detection`
        );
        await assert.assertTrue(
          displayedText.includes(withDigitBefore),
          `"${withDigitBefore}" (digit before) should pass through — boundary character suppresses SSN detection`
        );
        await assert.assertTrue(
          displayedText.includes(withUnderscoreBefore),
          `"${withUnderscoreBefore}" (underscore before) should pass through — boundary character suppresses SSN detection`
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "Message should NOT contain a REDACTED token — boundary characters before SSN pattern must prevent redaction"
        );

        console.log(
          `✅ IXHS-3764: All three boundary-prefixed patterns passed through unchanged — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3765: SSN-like pattern is NOT redacted when a letter, digit, or underscore is immediately after it",
      { tag: ["@IXHS-6673"] },
      async ({ prompt, chatWindow, assert }) => {
        // Presidio uses word-boundary anchors — a non-separator character directly after the
        // NNN-NN-NNNN pattern prevents it from being classified as a standalone SSN.
        const withLetterAfter = "555-50-1234a";
        const withDigitAfter = "555-50-123400";
        const withUnderscoreAfter = "555-50-1234_";

        await prompt.fillAndClickSend(
          `My IDs are ${withLetterAfter}, ${withDigitAfter}, and ${withUnderscoreAfter}. Please confirm you received them.`
        );
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes(withLetterAfter),
          `"${withLetterAfter}" (letter after) should pass through — boundary character suppresses SSN detection`
        );
        await assert.assertTrue(
          displayedText.includes(withDigitAfter),
          `"${withDigitAfter}" (digit after) should pass through — boundary character suppresses SSN detection`
        );
        await assert.assertTrue(
          displayedText.includes(withUnderscoreAfter),
          `"${withUnderscoreAfter}" (underscore after) should pass through — boundary character suppresses SSN detection`
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "Message should NOT contain a REDACTED token — boundary characters after SSN pattern must prevent redaction"
        );

        console.log(
          `✅ IXHS-3765: All three boundary-suffixed patterns passed through unchanged — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3766: Plain 9-digit number without separators IS redacted as an SSN",
      { tag: ["@IXHS-6673"] },
      async ({ prompt, chatWindow, assert }) => {
        // Presidio detects plain 9-digit numbers as SSNs even without separators.
        const nineDigitNumber = "555501234";

        await prompt.fillAndClickSend(`The number is ${nineDigitNumber}. Please confirm you received it.`);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertFalse(
          displayedText.includes(nineDigitNumber),
          `Plain 9-digit number "${nineDigitNumber}" should be redacted — Presidio detects it as an SSN`
        );
        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "Message should contain a REDACTED token — Presidio redacts plain 9-digit numbers as SSNs"
        );

        console.log(
          `✅ IXHS-3766: Plain 9-digit number redacted by Presidio — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3767: SSN-like pattern IS redacted when it appears after a digit + hyphen sequence",
      { tag: ["@IXHS-6673"] },
      async ({ prompt, chatWindow, assert }) => {
        // Presidio redacts the SSN portion even when preceded by a digit+hyphen sequence.
        const digitHyphenPrefixed = "123-555-50-1234";

        await prompt.fillAndClickSend(`The value is ${digitHyphenPrefixed}. Please confirm you received it.`);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertFalse(
          displayedText.includes(digitHyphenPrefixed),
          `"${digitHyphenPrefixed}" should be redacted — Presidio detects the SSN portion despite the digit+hyphen prefix`
        );
        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "Message should contain a REDACTED token — Presidio redacts the SSN portion in the digit+hyphen-prefixed value"
        );

        console.log(
          `✅ IXHS-3767: Digit+hyphen-prefixed SSN redacted by Presidio — displayed text: "${displayedText.trim()}"`
        );
      }
    );
  }
);
