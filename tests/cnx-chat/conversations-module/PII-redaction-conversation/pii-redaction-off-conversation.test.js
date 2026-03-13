/**
 * @module PII Redaction Conversations
 *
 * This module tests PII redaction behavior in conversations when the PII toggle is OFF.
 * The test creates an assistant with PII redaction disabled, then sends messages
 * containing sensitive PII data (names, phone numbers, emails, SSNs, payment cards)
 * and validates that the assistant responds normally without error messages.
 *
 * The test suite includes:
 *
 * 1. **Setup**: Creates a new assistant with PII redaction toggle OFF.
 * 2. **Test Cases Covered**:
 *    - **IXHS-7310**: Sends an email generation request with PII data and validates no moderation errors.
 *    - **IXHS-3557**: Sends credit card details and validates the PII warning does not block the message.
 *    - **IXHS-3558**: Sends email addresses and validates the PII warning does not block the message.
 *
 * @author Sean McLemore
 */
import { test } from "../../../../fixtures/base.fixture";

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
  { tag: ["@feature=PII-redaction", "@cnxchatRegression", "@cnxchat-pii-redaction", "@hotfix-1.10.2"], retries: 1 },
  () => {
    let assistantName;

    test.beforeEach(async ({ loginPage, header, assistantLibrary, rightMenu, assert }) => {
      assistantName = `automation-pii-off-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();

      // Create assistant with PII redaction OFF
      console.log(`Creating assistant: ${assistantName} with PII redaction OFF`);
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

      // Refresh page and search for the assistant (retry reloads if not found immediately)
      console.log("Refreshing page and searching for assistant...");
      await assistantLibrary.reloadAndSelectAssistant(assistantName);
    });

    test.afterEach(async ({ assistantLibrary }) => {
      console.log(`Cleaning up assistant: ${assistantName}`);
      await assistantLibrary.deleteAssistant(assistantName);
    });

    test(
      "IXHS-7310 IXHS-3271: PII toggle OFF - Send message with PII data and validate assistant responds without errors",
      { tag: ["@cnxchatSmoke"] },
      async ({ prompt, chatWindow, assert, page }) => {
        // Send the PII message
        console.log("Sending PII message to assistant...");
        await prompt.enterTextInTextarea(piiMessage);

        // Verify the PII warning div does NOT appear
        console.log("Verifying PII warning message does not appear...");
        const piiWarning = page
          .locator("div.whitespace-pre-wrap.text-left")
          .filter({ hasText: "Your message contains personal information" });

        await assert.assertElementNotVisible(piiWarning, 10000);
        console.log("✅ PII warning div did not appear");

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

        console.log("PII conversation test passed — assistant responded normally with PII data");
      }
    );

    test(
      "IXHS-3557 IXHS-3283: PII toggle OFF - Credit card details are not blocked by PII redaction",
      { tag: ["@cnxchatSmoke"] },
      async ({ prompt, chatWindow, assert, page }) => {
        const creditCardMessage =
          "Repeat back the following credit card number exactly as provided: 4111 1111 1111 1111";

        console.log("Sending credit card message to assistant...");
        await prompt.enterTextInTextarea(creditCardMessage);

        // Verify the PII warning div does NOT appear (app-level redaction should not trigger)
        const piiWarning = page
          .locator("div.whitespace-pre-wrap.text-left")
          .filter({ hasText: "Your message contains personal information" });

        await assert.assertElementNotVisible(piiWarning, 10000);
        console.log("✅ PII warning div did not appear — message was not blocked by PII redaction");

        // Validate the assistant responds (the model may refuse to repeat the card number, that's expected)
        const actualContent = await chatWindow.getAnyContentFromChatResponse(assistantName);
        console.log(`Assistant response: ${actualContent?.substring(0, 200)}...`);

        await assert.assertIsTruthy(
          actualContent?.length > 0,
          "Assistant did not respond — expected a response when PII redaction is OFF"
        );

        console.log("✅ Message was delivered to the assistant without PII redaction blocking it");
      }
    );

    test(
      "IXHS-3558 IXHS-3562: PII toggle OFF - Email address is not blocked by PII redaction",
      { tag: ["@cnxchatSmoke"] },
      async ({ prompt, chatWindow, assert, page }) => {
        const emailMessage = "Repeat back the following email address exactly as provided: ethan.carter@example.net";

        console.log("Sending email address message to assistant...");
        await prompt.enterTextInTextarea(emailMessage);

        // Verify the PII warning div does NOT appear
        const piiWarning = page
          .locator("div.whitespace-pre-wrap.text-left")
          .filter({ hasText: "Your message contains personal information" });

        await assert.assertElementNotVisible(piiWarning, 10000);
        console.log("✅ PII warning div did not appear");

        // Validate the assistant responds (the model may refuse to repeat the email, that's expected)
        const actualContent = await chatWindow.getAnyContentFromChatResponse(assistantName);
        console.log(`Assistant response: ${actualContent?.substring(0, 200)}...`);

        await assert.assertIsTruthy(
          actualContent?.length > 0,
          "Assistant did not respond — expected a response when PII redaction is OFF"
        );

        console.log("✅ Message was delivered to the assistant without PII redaction blocking it");
      }
    );
  }
);
