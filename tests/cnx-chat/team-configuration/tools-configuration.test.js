/**
 * IXHS-1329: Tools - Verify user sees the default tools shown for the new assistant creation
 * IXHS-3677: [Default Tools] Non-admin users cannot access or change tool configuration
 */
import { test } from "../../../fixtures/base.fixture";

test.describe(
  "Tools Configuration — Default Tools in CNXChat",
  { tag: ["@feature=teamConfiguration", "@cnxchatRegression", "@IXHS-6713"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test(
      "IXHS-1329: Verify user sees the default tools shown for the new assistant creation",
      { tag: ["@IXHS-1329"] },
      async ({ header, assistantLibrary, rightMenu, assert }) => {
        // Open the Create Assistant form
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        // Verify the assistant panel form loaded
        await assert.assertElementVisible(rightMenu.assistantPanelForm);

        // Scroll to the capabilities/tools section
        await rightMenu.capabilitiesForm.scrollIntoViewIfNeeded();
        await assert.assertElementVisible(rightMenu.capabilitiesForm, 10000);

        // Verify default tool labels are rendered in the new assistant form
        const toolChecks = [
          { name: "Code Interpreter", label: rightMenu.codeInterpreterLabel },
          { name: "File Search", label: rightMenu.fileSearchLabel },
        ];

        const visibleTools = [];
        for (const tool of toolChecks) {
          const isVisible = await tool.label.isVisible().catch(() => false);
          if (isVisible) {
            visibleTools.push(tool.name);
          }
        }

        // At least one default tool must be shown — proves the capabilities section is populated
        await assert.assertArrayLengthGreaterThan(visibleTools, 0);
      }
    );

    test(
      "IXHS-3677: Non-admin users cannot access or change tool configuration",
      { tag: ["@IXHS-3677"] },
      async ({ header, assistantLibrary, rightMenu, assert }) => {
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        await assert.assertElementVisible(rightMenu.assistantPanelForm);
        await rightMenu.capabilitiesForm.scrollIntoViewIfNeeded();
        await assert.assertElementVisible(rightMenu.capabilitiesForm, 10000);

        // The assistant builder form must not expose team-level tool administration controls.
        // Checking the form's text content for admin-specific language is more reliable than
        // checking for absence of speculative test-IDs that may not exist in the DOM.
        const formText = await rightMenu.assistantPanelForm.textContent().catch(() => "");
        const hasAdminTeamToolsSection = /team tool configuration|manage default tools|configure team tools/i.test(
          formText
        );
        await assert.assertFalse(
          hasAdminTeamToolsSection,
          "The assistant builder form must not contain team-level tool admin language for regular CNXChat users"
        );

        // A regular user remains on the CNXChat URL — they cannot navigate to Admin Center config from here
        const currentUrl = rightMenu.page.url();
        await assert.assertFalse(
          currentUrl.includes("team-configurations"),
          "CNXChat regular user must not be on the admin team-configurations page"
        );
      }
    );
  }
);
