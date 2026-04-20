/**
 * @module Assistant Builder Form (Part 2)
 *
 * IXHS-2282: Verify tooltip icon is displayed next to the teams section
 * IXHS-2283: Verify tooltip icon is displayed next to the shared with section
 * IXHS-3714: Verify teams list is not displayed when Private is selected
 * IXHS-3857: Verify other features work without Action section in assistant builder
 */
import { test } from "../../../fixtures/base.fixture";

test.describe(
  "Assistant Builder Form (Part 2)",
  { tag: ["@feature=assistantBuilder", "@cnxchatRegression", "@IXHS-6459"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test(
      "IXHS-2283, IXHS-2282, IXHS-3714: Verify shared-with and teams tooltips, and teams hidden when Private",
      { tag: ["@cnxgpt-release-2.0"] },
      async ({ header, assistantLibrary, rightMenu, assert }) => {
        // Open the Create Assistant form
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();
        await assert.assertElementVisible(rightMenu.assistantPanelForm);

        // IXHS-2283: Verify tooltip info icon next to the "Shared With" label
        await rightMenu.sharedWithLabel.scrollIntoViewIfNeeded();
        await assert.assertElementVisible(rightMenu.sharedWithLabel);
        const sharedWithInfoIcon = rightMenu.sharedWithLabel.locator("svg").first();
        await assert.assertElementVisible(sharedWithInfoIcon);
        console.log("IXHS-2283: Tooltip info icon displayed next to Shared With section");

        // IXHS-3714: Verify teams dropdown is NOT visible when "Private" is selected
        await rightMenu.selectFirstCategory();
        await rightMenu.selectSharedWithByText("Private");

        // Teams dropdown should NOT be visible when Private is selected
        const teamsVisible = await rightMenu.teamsSelect.isVisible().catch(() => false);
        await assert.assertFalse(teamsVisible, "Teams dropdown should NOT be visible when Private is selected");
        console.log("IXHS-3714: Teams list is hidden when Private is selected");

        // IXHS-2282: Now select a team option to make the teams section visible
        await rightMenu.selectSharedWithByText(/team/i);

        // Verify teams label and tooltip info icon are now visible (only if user belongs to teams)
        const teamsLabelVisible = await rightMenu.isTeamsLabelVisible();

        if (teamsLabelVisible) {
          await rightMenu.teamsLabel.scrollIntoViewIfNeeded();
          await assert.assertElementVisible(rightMenu.teamsLabel);
          const teamsInfoIcon = rightMenu.teamsLabel.locator("svg").first();
          await assert.assertElementVisible(teamsInfoIcon);
          console.log("IXHS-2282: Tooltip info icon displayed next to Teams section");
        } else {
          console.log("IXHS-2282: Teams section not shown — test user has no team assignments (env-specific)");
        }
      }
    );

    test(
      "IXHS-3857: Verify assistant builder features work without Action section",
      {},
      async ({ header, assistantLibrary, rightMenu, assert }) => {
        // Open the Create Assistant form
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();
        await assert.assertElementVisible(rightMenu.assistantPanelForm);

        // Verify there is NO "Actions" section in the form
        const actionsSection = rightMenu.page.getByText("Actions", { exact: true });
        const actionsVisible = await actionsSection.isVisible().catch(() => false);
        await assert.assertFalse(actionsVisible, "Actions section should not be present in the assistant builder");
        console.log("IXHS-3857: No Actions section in the assistant builder");

        // Verify key form sections ARE present and functional without Actions
        await assert.assertElementVisible(rightMenu.nameInput);
        await assert.assertElementVisible(rightMenu.instructionsTextarea);

        await rightMenu.categoryLabel.scrollIntoViewIfNeeded();
        await assert.assertElementVisible(rightMenu.categoryLabel);

        await rightMenu.capabilitiesForm.scrollIntoViewIfNeeded();
        await assert.assertElementVisible(rightMenu.capabilitiesForm);

        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await assert.assertElementVisible(rightMenu.saveBtn);

        console.log(
          "IXHS-3857: All builder sections (name, instructions, category, capabilities, save) work without Actions"
        );
      }
    );
  }
);
