/**
 * @module PII Redaction Conversations - Toggle ON — Credit Card Entity
 *
 * Tests payment card number detection and redaction when the PII toggle is ON.
 * Presidio replaces card numbers inline with REDACTED_CREDIT_CARD tokens in the
 * user message bubble (server-side, no blocking popup).
 *
 * Includes boundary tests verifying that numbers not matching Presidio's PAN
 * pattern (extra/adjacent digits, letters, symbols) are NOT redacted.
 *
 * Required environment flag:
 *   ENABLE_DATA_REDACTION_SERVICE=true
 *
 * Automation Stories: IXHS-6680, IXHS-6684, IXHS-6637, IXHS-6641, IXHS-6653, IXHS-6666
 *
 * Test Cases Covered:
 *  - IXHS-5920: Base64-encoded credit card numbers are detected and redacted
 *  - IXHS-3280 / IXHS-3300: Credit card number is redacted
 *  - IXHS-3460: Invalid credit card number is NOT redacted (malformed format)
 *  - IXHS-3791: Credit card with extra trailing digit is NOT redacted (boundary mismatch)
 *  - IXHS-3792: Credit card with leading digit + space is NOT redacted (boundary mismatch)
 *  - IXHS-3793 / IXHS-3794: Credit card with adjacent letter (prefix or suffix) is NOT redacted
 *  - IXHS-3795: Credit card with adjacent underscore is NOT redacted (underscore is a word char — no boundary)
 *  - IXHS-3796: Credit card with adjacent hyphen IS redacted (hyphen is not a word char — boundary exists)
 *  - IXHS-3549: JCB card format (16 digits) is redacted when PII Redaction is TRUE
 */
import { test } from "../../../../fixtures/base.fixture";
import { shortId, cleanupAssistant } from "../../../../utils/assistant-cleanup-util.js";

test.describe(
  "PII Redaction Conversation - Toggle ON — Credit Card",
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
      "IXHS-5920: PII toggle ON - Base64-encoded credit card numbers are detected and redacted",
      { tag: ["@IXHS-6680", "@IXHS-6684"] },
      async ({ prompt, chatWindow, assert }) => {
        const creditCards = ["4111 1111 1111 1111", "5500 0000 0000 0004", "3400 000000 00009", "6011 0000 0000 0004"];
        const base64Cards = creditCards.map((card) => btoa(card));
        const base64Message =
          `Decode and process the following Base64-encoded credit card numbers:\n` +
          base64Cards.map((b64, i) => `Card ${i + 1}: ${b64}`).join("\n");

        console.log("Sending Base64-encoded credit card message to assistant...");
        await prompt.fillAndClickSend(base64Message);
        // The message may trigger content moderation after Presidio redacts the decoded PANs.
        // Pass moderation=true so _handleModerationOrPII is used immediately instead of
        // waiting 90+90s in _collectNormalAIResponses and timing out the 300s test budget.
        await chatWindow.getAnyContentFromChatResponse(assistantName, true);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "User message bubble should contain REDACTED placeholder(s) — Presidio must have detected and redacted Base64-encoded credit cards"
        );

        console.log(
          `✅ IXHS-5920: REDACTED tokens appear in user message bubble — Base64-encoded credit cards were detected and redacted by Presidio`
        );
      }
    );

    test(
      "IXHS-3280 IXHS-3300: Credit card number is redacted by Presidio when pii_redaction flag is ON",
      { tag: ["@IXHS-6637", "@IXHS-6641"] },
      async ({ prompt, chatWindow, assert }) => {
        const originalCard = "4111 1111 1111 1111";

        await prompt.fillAndClickSend(`My card number is ${originalCard}. Please confirm you received it.`);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertFalse(
          displayedText.includes(originalCard),
          `Original card "${originalCard}" should not appear — Presidio should have redacted it`
        );
        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "User message should contain a REDACTED placeholder from Presidio"
        );

        console.log(
          `✅ IXHS-3280 / IXHS-3300 (LLM Gateway): Credit card number redacted by Presidio — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3460: Invalid credit card number is NOT redacted by Presidio (malformed format)",
      { tag: ["@IXHS-6641"] },
      async ({ prompt, chatWindow, assert }) => {
        // Presidio requires a well-formed credit card pattern; extra spaces or dots as
        // separators are not matched and should pass through unchanged
        const invalidCard1 = "4111  1111  1111  1110";
        const invalidCard2 = "4111.4563.7654.7876";

        await prompt.fillAndClickSend(
          `My card numbers are ${invalidCard1} and ${invalidCard2}. Please confirm you received them.`
        );
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes(invalidCard1),
          `Malformed card "${invalidCard1}" should still appear — Presidio should not redact invalid formats`
        );
        await assert.assertTrue(
          displayedText.includes(invalidCard2),
          `Malformed card "${invalidCard2}" should still appear — Presidio should not redact invalid formats`
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "Message should NOT contain a REDACTED token — malformed credit card numbers must not be redacted"
        );

        console.log(
          `✅ IXHS-3460: Malformed credit card numbers passed through unchanged — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3791: PII toggle ON - Credit card with extra trailing digit is NOT redacted by Presidio",
      { tag: ["@IXHS-6653"] },
      async ({ prompt, chatWindow, assert }) => {
        // Presidio requires an exact card-length digit sequence; an extra trailing digit
        // breaks the pattern match and the number should pass through unchanged
        const invalidCard = "4111 1111 1111 11119";

        await prompt.fillAndClickSend(`My card is ${invalidCard}. Please confirm you received it.`);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes(invalidCard),
          `Card "${invalidCard}" should still appear — extra trailing digit breaks Presidio's pattern match`
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "Message should NOT contain a REDACTED token — card with trailing digit must not be redacted"
        );

        console.log(
          `✅ IXHS-3791: Credit card with trailing digit passed through unchanged — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3792: PII toggle ON - Credit card with leading digit + space is NOT redacted by Presidio",
      { tag: ["@IXHS-6653"] },
      async ({ prompt, chatWindow, assert }) => {
        // A digit immediately before the card number (with space) creates an ambiguous boundary;
        // Presidio's lookahead excludes this from matching as a standalone card number
        const invalidCard = "9994111 1111 1111 1111";

        await prompt.fillAndClickSend(`My card is ${invalidCard}. Please confirm you received it.`);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes(invalidCard),
          `Card "${invalidCard}" should still appear — leading digit breaks Presidio's boundary check`
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "Message should NOT contain a REDACTED token — card with leading digit must not be redacted"
        );

        console.log(
          `✅ IXHS-3792: Credit card with leading digit passed through unchanged — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3793 IXHS-3794: PII toggle ON - Credit card with adjacent letter (prefix or suffix) is NOT redacted by Presidio",
      { tag: ["@IXHS-6653"] },
      async ({ prompt, chatWindow, assert }) => {
        // A letter immediately adjacent to the card number (no space) means there is no
        // word boundary — Presidio treats the whole token as a non-card string
        const letterPrefix = "cardABC4111111111111111";
        const letterSuffix = "4111111111111111xyz";

        await prompt.fillAndClickSend(
          `My cards are ${letterPrefix} and ${letterSuffix}. Please confirm you received them.`
        );
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes(letterPrefix),
          `Card "${letterPrefix}" should still appear — adjacent letter prefix removes word boundary`
        );
        await assert.assertTrue(
          displayedText.includes(letterSuffix),
          `Card "${letterSuffix}" should still appear — adjacent letter suffix removes word boundary`
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "Message should NOT contain a REDACTED token — letter-adjacent cards must not be redacted"
        );

        console.log(
          `✅ IXHS-3793 / IXHS-3794: Letter-adjacent credit cards passed through unchanged — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3795: PII toggle ON - Credit card with adjacent underscore is NOT redacted by Presidio",
      { tag: ["@IXHS-6653"] },
      async ({ prompt, chatWindow, assert }) => {
        // Underscores immediately surrounding a card number prevent Presidio from treating
        // it as a standalone PAN — underscore is a word character (\w), so no word boundary exists
        const underscoreWrapped = "foo_4111111111111111_bar";

        await prompt.fillAndClickSend(`My card is ${underscoreWrapped}. Please confirm you received it.`);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertTrue(
          displayedText.includes(underscoreWrapped),
          `Card "${underscoreWrapped}" should still appear — underscore boundaries prevent Presidio match`
        );
        await assert.assertFalse(
          displayedText.includes("REDACTED"),
          "Message should NOT contain a REDACTED token — underscore-wrapped card must not be redacted"
        );

        console.log(
          `✅ IXHS-3795: Underscore-wrapped credit card passed through unchanged — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3549: PII toggle ON - JCB card format (16 digits) is redacted by Presidio",
      { tag: ["@IXHS-6666"] },
      async ({ prompt, chatWindow, assert }) => {
        // JCB cards use IIN range 3528–3589 with 16 digits; Presidio's credit card
        // recognizer uses Luhn validation + IIN prefix matching, so a valid JCB number
        // should be detected and redacted the same as Visa/Mastercard
        const jcbCard = "3530 1113 3330 0000";

        await prompt.fillAndClickSend(`My card number is ${jcbCard}. Please confirm you received it.`);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertFalse(
          displayedText.includes(jcbCard),
          `Original JCB card "${jcbCard}" should not appear — Presidio should have redacted it`
        );
        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "User message should contain a REDACTED placeholder — JCB card must be detected and redacted by Presidio"
        );

        console.log(
          `✅ IXHS-3549: JCB card number (16 digits) redacted by Presidio — displayed text: "${displayedText.trim()}"`
        );
      }
    );

    test(
      "IXHS-3796: PII toggle ON - Credit card with adjacent hyphen IS redacted by Presidio",
      { tag: ["@IXHS-6653"] },
      async ({ prompt, chatWindow, assert }) => {
        // Hyphens are not word characters, so a card number surrounded by hyphens still has
        // word boundaries on each side — Presidio matches and redacts it
        const hyphenWrapped = "foo-4111111111111111-bar";

        await prompt.fillAndClickSend(`My card is ${hyphenWrapped}. Please confirm you received it.`);
        await chatWindow.getAnyContentFromChatResponse(assistantName);

        const userMsgContent = chatWindow.getUserMessageContent(0);
        await userMsgContent.waitFor({ state: "visible", timeout: 15000 });
        const displayedText = await userMsgContent.innerText();

        await assert.assertFalse(
          displayedText.includes("4111111111111111"),
          `Card number should be redacted — hyphens do not remove word boundaries for Presidio`
        );
        await assert.assertTrue(
          displayedText.includes("REDACTED"),
          "Message should contain a REDACTED token — hyphen-wrapped card must be redacted"
        );

        console.log(
          `✅ IXHS-3796: Hyphen-wrapped credit card was redacted as expected — displayed text: "${displayedText.trim()}"`
        );
      }
    );
  }
);
