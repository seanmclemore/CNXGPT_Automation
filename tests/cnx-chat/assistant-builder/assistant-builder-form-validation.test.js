/**
 * @module Assistant Builder - Form Validation
 *
 * This module verifies that the assistant builder form contains expected UI elements
 * and validates form field constraints without actually creating an assistant.
 *
 * The test suite includes:
 *
 * 1. **Test Cases Covered**:
 *    - Verify "Settings & Privacy" label is above the "PII Redaction" section.
 *    - Verify PII redaction reason field requires a minimum of 10 characters.
 *    - Verify PII redaction reason has a maximum of 250 characters.
 *    - Verify PII reason text box is not visible when PII Redaction is ON.
 *    - Verify PII reason is required when PII flag is OFF.
 *
 * @author Sean McLemore
 */
import { test } from "../../../fixtures/base.fixture";

test.describe(
  "Assistant Builder - Form Validation",
  { tag: ["@feature=assistantBuilder", "@cnxchatRegression", "@assistant-builder-form-validation"] },
  () => {
    test.beforeEach(async ({ loginPage, header, assistantLibrary }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
    });

    test("IXHS-3275: Verify Settings & Privacy label is above PII Redaction title", async ({ rightMenu, assert }) => {
      // Locate "Settings & Privacy" label
      await assert.assertElementVisible(rightMenu.settingsAndPrivacyLabel);
      await assert.assertElementContainsText(rightMenu.settingsAndPrivacyLabel, "Settings & Privacy");

      // Locate "PII Redaction" span
      await assert.assertElementVisible(rightMenu.piiRedactionTitle);

      // Verify Settings & Privacy is above PII Redaction (lower Y = higher on page)
      const settingsBox = await rightMenu.settingsAndPrivacyLabel.boundingBox();
      const piiBox = await rightMenu.piiRedactionTitle.boundingBox();

      await assert.assertTrue(
        settingsBox.y < piiBox.y,
        `"Settings & Privacy" (y: ${settingsBox.y}) should be above "PII Redaction" (y: ${piiBox.y})`
      );

      console.log("✅ Settings & Privacy label is above PII Redaction title");
    });

    test("IXHS-3296: Verify PII redaction reason requires minimum 10 characters", async ({ rightMenu, assert }) => {
      // Toggle PII redaction OFF to reveal the reason input
      await rightMenu.piiRedactionToggle.waitFor({ state: "visible" });
      await rightMenu.piiRedactionToggle.click();

      // Type a short reason (less than 10 chars)
      await rightMenu.piiRedactionReasonInput.waitFor({ state: "visible" });
      await rightMenu.piiRedactionReasonInput.fill("short");

      // Click the Create button to trigger validation
      await rightMenu.createBtn.click();

      // Verify the error message appears
      await assert.assertElementVisible(rightMenu.piiRedactionReasonError);
      await assert.assertElementContainsText(rightMenu.piiRedactionReasonError, "Minimum length is 10 characters.");

      console.log("✅ Error message displayed for reason with less than 10 characters");
    });

    test("IXHS-3286 IXHS-3297: Verify PII redaction reason has a maximum of 250 characters", async ({
      rightMenu,
      assert,
    }) => {
      // Toggle PII redaction OFF to reveal the reason input
      await rightMenu.piiRedactionToggle.waitFor({ state: "visible" });
      await rightMenu.piiRedactionToggle.click();

      // Type a string longer than 250 characters
      const longText = "A".repeat(260);
      await rightMenu.piiRedactionReasonInput.waitFor({ state: "visible" });
      await rightMenu.piiRedactionReasonInput.fill(longText);

      // Verify the input value is truncated to 250 characters
      const inputValue = await rightMenu.piiRedactionReasonInput.inputValue();
      await assert.assertTrue(
        inputValue.length <= 250,
        `Expected input length to be at most 250, but got ${inputValue.length}`
      );

      // Click the Create button and verify "Minimum length is 10 characters." error is NOT shown
      await rightMenu.createBtn.click();
      await assert.assertElementNotVisible(rightMenu.piiRedactionReasonError);

      console.log("✅ PII redaction reason is capped at 250 characters and no min-length error is shown");
    });

    test("IXHS-3284: Verify PII reason text box is not visible when PII Redaction is ON", async ({
      rightMenu,
      assert,
    }) => {
      // PII Redaction is ON by default — verify the reason input is NOT visible
      await rightMenu.piiRedactionToggle.waitFor({ state: "visible" });
      await assert.assertElementNotVisible(rightMenu.piiRedactionReasonInput);

      console.log("✅ PII reason text box is not visible when PII Redaction is ON");
    });

    test("IXHS-3294,3295: Verify PII reason is required when PII flag is OFF", async ({ rightMenu, assert, page }) => {
      // Fill the entire form except PII reason
      await rightMenu.fillNewAssistantForm(
        "automation-pii-required-test",
        "automation test description",
        "automation test instructions"
      );
      await rightMenu.selectCategory("CX");
      await rightMenu.selectSharedWith("Private");

      // Toggle PII redaction OFF to reveal the reason input
      await rightMenu.piiRedactionToggle.waitFor({ state: "visible" });
      await rightMenu.piiRedactionToggle.click();

      // Verify the reason input is now visible but leave it empty
      await assert.assertElementVisible(rightMenu.piiRedactionReasonInput);

      // Click Create to trigger validation
      await rightMenu.createBtn.click();

      // Verify the required error message appears
      const errorMessage = page.locator("div.whitespace-pre-wrap.text-left", {
        hasText: "Please provide a reason for enabling PII.",
      });
      await assert.assertElementVisible(errorMessage);

      console.log("✅ Required error message displayed when PII reason is empty");
    });
  }
);
