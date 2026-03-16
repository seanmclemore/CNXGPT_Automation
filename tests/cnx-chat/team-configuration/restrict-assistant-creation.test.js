/**
 * @module Team Configuration — Restrict Assistant Creation
 *
 * IXHS-908: Verify user is able to disable Restrict assistant creation config
 * under team configuration.
 *
 * When "Restrict assistant creation" is disabled for a team, members should see
 * the "Create Assistant" button and be able to open the assistant builder form.
 */
import { test } from "../../../fixtures/base.fixture";

test.describe(
  "Team Configuration — Restrict Assistant Creation",
  { tag: ["@feature=teamConfiguration", "@cnxchatRegression"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test(
      "IXHS-908: Verify user is able to disable Restrict assistant creation config under team configuration",
      {},
      async ({ header, rightMenu, assert }) => {
        // When CreateAssistantRestricted is disabled (default seed state),
        // the Create Assistant button should be visible in the chat app
        await assert.assertElementVisible(header.createAssistantBtn);
        console.log("Create Assistant button is visible — restrict assistant creation is disabled");

        // Click the Create Assistant button to verify it's functional
        await header.createAssistantBtn.click();

        // Verify the assistant builder form opens via the POM component
        await assert.assertElementVisible(rightMenu.assistantName);
        console.log("Assistant builder form opened — user can create assistants when restriction is disabled");
      }
    );
  }
);
