/**
 * @module Assistant Builder - Guardrail Moderation Validation
 *
 * This module verifies that the guardrail moderation toggle and justification
 * field in the assistant builder form behave correctly without creating an assistant.
 *
 * Test Cases Covered:
 *  - IXHS-7721: Verify guardrail toggle is ON by default with enabled info text
 *  - IXHS-7722: Verify toggling guardrail OFF reveals justification textarea and disabled info
 *  - IXHS-7723: Verify toggling guardrail back ON hides justification textarea
 *  - IXHS-7724: Verify guardrail justification requires minimum 10 characters
 *  - IXHS-7725: Verify error toast when submitting with guardrail OFF and no justification
 *  - IXHS-7726: Verify guardrail and PII redaction toggles are independent
 *  - IXHS-7727: Verify justification rejects text exceeding 250 characters
 */
import { test } from "../../../fixtures/base.fixture";

test.describe(
  "Assistant Builder - Guardrail Moderation Validation",
  { tag: ["@feature=assistantBuilder", "@cnxchatRegression", "@guardrail-moderation-validation", "@IXHS-7001"] },
  () => {
    test.beforeEach(async ({ loginPage, header, assistantLibrary }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");
      await assistantLibrary.navigateToLibrary();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
    });

    test(
      "IXHS-7721: Verify guardrail toggle is ON by default with enabled info text",
      {
        tag: ["@IXHS-7721", "@IXHS-7001", "@cnxgpt-release-2.0"],
      },
      async ({ rightMenu, assert }) => {
        await rightMenu.guardrailModerationToggle.scrollIntoViewIfNeeded();
        await assert.assertElementAttribute(rightMenu.guardrailModerationToggle, "aria-checked", "true");

        await assert.assertElementVisible(rightMenu.guardrailModerationEnabledInfo);
        await assert.assertElementContainsText(
          rightMenu.guardrailModerationEnabledInfo,
          "Guardrail moderation is enabled"
        );

        await assert.assertElementNotVisible(rightMenu.guardrailModerationReasonInput);

        console.log("✅ Guardrail toggle is ON by default and enabled info text is displayed");
      }
    );

    test(
      "IXHS-7722: Verify toggling guardrail OFF reveals justification textarea and disabled info",
      {
        tag: ["@IXHS-7722", "@IXHS-7001", "@cnxgpt-release-2.0"],
      },
      async ({ rightMenu, assert }) => {
        await rightMenu.guardrailModerationToggle.scrollIntoViewIfNeeded();
        await rightMenu.guardrailModerationToggle.click();

        // Wait for the textarea to appear (confirms the toggle state change completed)
        await rightMenu.guardrailModerationReasonInput.waitFor({ state: "visible" });

        await assert.assertElementAttribute(rightMenu.guardrailModerationToggle, "aria-checked", "false");

        await assert.assertElementVisible(rightMenu.guardrailModerationDisabledInfo);
        await assert.assertElementContainsText(
          rightMenu.guardrailModerationDisabledInfo,
          "Disabling guardrail moderation removes content moderation checks"
        );

        await assert.assertElementVisible(rightMenu.guardrailModerationReasonInput);

        console.log("✅ Toggling guardrail OFF reveals justification textarea and disabled info");
      }
    );

    test(
      "IXHS-7723: Verify toggling guardrail back ON hides justification textarea",
      {
        tag: ["@IXHS-7723", "@IXHS-7001", "@cnxgpt-release-2.0"],
      },
      async ({ rightMenu, assert }) => {
        await rightMenu.guardrailModerationToggle.scrollIntoViewIfNeeded();

        // Toggle OFF and wait for the textarea to appear (confirms state change completed)
        await rightMenu.guardrailModerationToggle.click();
        await rightMenu.guardrailModerationReasonInput.waitFor({ state: "visible" });
        await assert.assertElementVisible(rightMenu.guardrailModerationReasonInput);
        await assert.assertElementAttribute(rightMenu.guardrailModerationToggle, "aria-checked", "false");

        // Toggle back ON
        await rightMenu.guardrailModerationToggle.scrollIntoViewIfNeeded();
        await rightMenu.guardrailModerationToggle.click();

        // Verify toggle is ON and justification is hidden
        await assert.assertElementAttribute(rightMenu.guardrailModerationToggle, "aria-checked", "true");
        await assert.assertElementVisible(rightMenu.guardrailModerationEnabledInfo);
        await assert.assertElementNotVisible(rightMenu.guardrailModerationReasonInput);

        console.log("✅ Toggling guardrail back ON hides justification textarea");
      }
    );

    test(
      "IXHS-7724: Verify guardrail justification requires minimum 10 characters",
      {
        tag: ["@IXHS-7724", "@IXHS-7001", "@cnxgpt-release-2.0"],
      },
      async ({ rightMenu, assert }) => {
        await rightMenu.guardrailModerationToggle.scrollIntoViewIfNeeded();
        await rightMenu.guardrailModerationToggle.click();

        await rightMenu.guardrailModerationReasonInput.waitFor({ state: "visible" });
        await rightMenu.guardrailModerationReasonInput.fill("short");

        await rightMenu.createBtn.click();

        await assert.assertElementVisible(rightMenu.guardrailModerationReasonError);
        await assert.assertElementContainsText(
          rightMenu.guardrailModerationReasonError,
          "Minimum length is 10 characters."
        );

        console.log("✅ Error message displayed for justification with less than 10 characters");
      }
    );

    test(
      "IXHS-7725: Verify error toast when submitting with guardrail OFF and no justification",
      {
        tag: ["@IXHS-7725", "@IXHS-7001", "@cnxgpt-release-2.0"],
      },
      async ({ rightMenu }) => {
        await rightMenu.fillNewAssistantForm(
          "automation-guardrail-required-test",
          "automation test description",
          "automation test instructions"
        );
        await rightMenu.selectCategory("CX");
        await rightMenu.selectSharedWith("Private");

        await rightMenu.guardrailModerationToggle.scrollIntoViewIfNeeded();
        await rightMenu.guardrailModerationToggle.click();

        await rightMenu.guardrailModerationReasonInput.waitFor({ state: "visible" });

        await rightMenu.createBtn.click();

        await rightMenu.waitForErrorToast("Please provide a justification for disabling guardrail moderation.");

        console.log("✅ Error toast displayed when submitting with guardrail OFF and empty justification");
      }
    );

    test(
      "IXHS-7726: Verify guardrail and PII redaction toggles are independent",
      {
        tag: ["@IXHS-7726", "@IXHS-7001", "@cnxgpt-release-2.0"],
      },
      async ({ rightMenu, assert }) => {
        // Verify both toggles start ON
        await assert.assertElementAttribute(rightMenu.piiRedactionToggle, "aria-checked", "true");
        await assert.assertElementAttribute(rightMenu.guardrailModerationToggle, "aria-checked", "true");

        // Toggle PII OFF — guardrail should remain ON
        await rightMenu.piiRedactionToggle.scrollIntoViewIfNeeded();
        await rightMenu.piiRedactionToggle.click();
        await assert.assertElementAttribute(rightMenu.guardrailModerationToggle, "aria-checked", "true");

        // Toggle guardrail OFF — PII should remain OFF
        await rightMenu.guardrailModerationToggle.scrollIntoViewIfNeeded();
        await rightMenu.guardrailModerationToggle.click();
        await assert.assertElementAttribute(rightMenu.piiRedactionToggle, "aria-checked", "false");

        console.log("✅ Guardrail and PII redaction toggles operate independently");
      }
    );

    test(
      "IXHS-7727: Verify justification rejects text exceeding 250 characters",
      {
        tag: ["@IXHS-7727", "@IXHS-7001", "@cnxgpt-release-2.0"],
      },
      async ({ rightMenu, assert }) => {
        await rightMenu.guardrailModerationToggle.scrollIntoViewIfNeeded();
        await rightMenu.guardrailModerationToggle.click();

        await rightMenu.guardrailModerationReasonInput.waitFor({ state: "visible" });

        // Fill with 251 characters (exceeds 250 max)
        const longText = "A".repeat(251);
        await rightMenu.guardrailModerationReasonInput.fill(longText);

        await rightMenu.createBtn.click();

        await assert.assertElementVisible(rightMenu.guardrailModerationReasonError);
        await assert.assertElementContainsText(
          rightMenu.guardrailModerationReasonError,
          "Maximum length is 250 characters."
        );

        console.log("✅ Error message displayed for justification exceeding 250 characters");
      }
    );
  }
);
