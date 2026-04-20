import { test } from "../../../fixtures/base.fixture";

const randomNum = Math.floor(Math.random() * 1000000);
const assistantName = `automation-pii-off-${randomNum}`;

test.describe(
  "PII Redaction Toggle OFF",
  { tag: ["@feature=private-assistants", "@cnxchatRegression"], retries: 1 },
  () => {
    test.beforeEach(async ({ loginPage, header, assistantLibrary }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();

      // Create assistant
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
    });

    test.afterEach(async ({ assistantLibrary, rightMenu }) => {
      await rightMenu.verifyPiiRedactionIsOffAndReasonIsPresent(
        "Automation: validate behavior when PII redaction toggle is OFF"
      );
      await assistantLibrary.deleteAssistant(assistantName);
    });

    test(
      "PII toggle OFF: SSN should not be redacted or show moderation message",
      { tag: ["@cnxgpt-release-2.0-smoke"] },
      async ({ assistantLibrary, rightMenu, prompt, chatWindow, assert }) => {
        const created = await rightMenu.createNewAssistant(
          assistantName,
          "automation test assistant",
          "automation test instructions",
          "CX",
          "Private",
          "",
          {
            piiRedactionEnabled: false,
            piiRedactionOffReason: "Automation: validate behavior when PII redaction toggle is OFF",
          }
        );

        await assert.assertTrue(created, "Confirmation message was not displayed after creating assistant");

        await assistantLibrary.selectAssistantFromLibrary(assistantName);

        const query = "644-03-0199";
        await prompt.enterTextInTextarea(query);

        const actualContent = await chatWindow.getAnyContentFromChatResponse(assistantName);

        const normalResponseKeywords = /numbers|seems|numerical|secuence|dashes|digits|format/i;
        await assert.assertMatchesRegex(
          actualContent,
          normalResponseKeywords,
          "Assistant response did not contain expected keywords (numbers/dashes/etc) when toggle is OFF"
        );
      }
    );
  }
);
