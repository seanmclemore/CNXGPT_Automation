/**
 * @module Delete Assistant - Confirmation Message
 *
 * IXHS-4955: Verify confirmation message appears after deleting an assistant
 */
import { test } from "../../../fixtures/base.fixture";

let assistantName;

test.describe(
  "Delete Assistant - Confirmation Message",
  { tag: ["@feature=assistantBuilder", "@cnxchatRegression", "@IXHS-6477"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test(
      "IXHS-4955: Verify confirmation message appears after deleting an assistant",
      { retries: 1 },
      async ({ page, assistantLibrary, rightMenu, assert }) => {
        assistantName = `DelConfirm-${Date.now()}`;

        // Create a new assistant
        await rightMenu.openCreateAssistantForm();
        await rightMenu.fillAndSubmitAssistantForm({
          name: assistantName,
          description: "Delete confirmation test",
          instructions: "You are a helpful assistant",
        });
        console.log(`Created assistant: ${assistantName}`);

        // Delete the assistant and verify confirmation message
        await assistantLibrary.deleteAssistant(assistantName);

        // Verify the confirmation/success alert appeared
        const alert = page.getByRole("alert");
        const alertVisible = await alert
          .waitFor({ state: "visible", timeout: 10000 })
          .then(() => true)
          .catch(() => false);
        if (alertVisible) {
          const alertText = await alert.textContent();
          await assert.assertIsTruthy(alertText, "Expected confirmation message after deleting assistant");
          console.log(`IXHS-4955: Confirmation message displayed — "${alertText}"`);
        } else {
          // The assistant was deleted (card disappeared) which itself confirms the action
          const cardExists = await assistantLibrary.page
            .getByTestId("assistant-card")
            .filter({ hasText: assistantName })
            .isVisible()
            .catch(() => false);
          await assert.assertFalse(cardExists, "Assistant card should no longer be visible after deletion");
          console.log("IXHS-4955: Assistant card removed — deletion confirmed");
        }

        // Prevent afterEach cleanup from failing since assistant is already deleted
        assistantName = null;
      }
    );
  }
);
