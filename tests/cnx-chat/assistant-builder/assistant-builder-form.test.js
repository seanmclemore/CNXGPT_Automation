/**
 * @module Assistant Builder Form (Part 1)
 *
 * IXHS-1198: Verify error message for not selecting the team from the team dropdown
 * IXHS-1459: Verify cancel button is displayed next to save button on create/edit assistant form
 * IXHS-1767: Verify system-created assistants should not have any 3-dot menu on the card
 * IXHS-1790: Verify title 'Create assistant' is displayed for create assistant form
 * IXHS-2281: Verify tooltip icon is displayed next to the category section
 */
import { test } from "../../../fixtures/base.fixture";

test.describe(
  "Assistant Builder Form",
  { tag: ["@feature=assistantBuilder", "@cnxchatRegression", "@IXHS-6457"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test(
      "IXHS-1790, IXHS-1459, IXHS-2281: Verify create form title, cancel button, and category tooltip",
      {},
      async ({ header, assistantLibrary, rightMenu, assert }) => {
        // Open the Create Assistant form
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        // IXHS-1790: Verify "Create Assistant" title is displayed at the top of the form
        await assert.assertElementVisible(rightMenu.assistantPanelForm);
        const formTitle = rightMenu.page.locator("div.text-xl.font-bold").first();
        await assert.assertElementVisible(formTitle);
        const titleText = await formTitle.textContent();
        await assert.assertTextToContain(titleText.toLowerCase(), "create", "Form title should contain 'Create'");
        console.log(`IXHS-1790: Form title displayed — "${titleText}"`);

        // IXHS-1459: Verify cancel button is visible next to save button
        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await assert.assertElementVisible(rightMenu.saveBtn);

        const cancelBtn = rightMenu.page.getByTestId("create-cancel-button");
        await assert.assertElementVisible(cancelBtn);

        const cancelBox = await cancelBtn.boundingBox();
        const saveBox = await rightMenu.saveBtn.boundingBox();
        const sameRow = Math.abs(cancelBox.y - saveBox.y) < 20;
        await assert.assertTrue(sameRow, "Cancel and Save buttons should be on the same row");
        console.log("IXHS-1459: Cancel button displayed next to Save button");

        // IXHS-2281: Verify tooltip/info icon is displayed next to the category label
        const categoryLabel = rightMenu.page.getByTestId("assistant-category-label");
        await categoryLabel.scrollIntoViewIfNeeded();
        await assert.assertElementVisible(categoryLabel);

        const infoIcon = categoryLabel.locator("svg").first();
        await assert.assertElementVisible(infoIcon);
        console.log("IXHS-2281: Tooltip info icon displayed next to category section");
      }
    );

    test(
      "IXHS-1767, IXHS-1198: Verify system assistants have no 3-dot menu and team dropdown error",
      {},
      async ({ assistantLibrary, header, rightMenu, assert }) => {
        // IXHS-1767: Verify at least one assistant card has no 3-dot menu (system-created)
        await assistantLibrary.navigateToLibrary();
        const systemCardName = await assistantLibrary.findSystemAssistantCard();
        await assert.assertIsTruthy(
          systemCardName,
          "Expected at least one system-created assistant without 3-dot menu"
        );
        console.log(`IXHS-1767: System-created assistant "${systemCardName}" has no 3-dot menu`);

        // IXHS-1198: Open create form, select shared-with "Team" but no team, verify error toast
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        // Fill required fields
        await rightMenu.fillCreateFormFields(`ErrorTest-${Date.now()}`, "Team error test", "Test instructions");

        // Select a category
        await rightMenu.selectFirstCategory();

        // Select "Team" from shared-with but do NOT select any team
        await rightMenu.selectSharedWithByText(/team/i);

        // Try to save without selecting a team
        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();

        // Verify error toast appears
        await rightMenu.alertMsg.waitFor({ state: "visible", timeout: 15000 });
        const alertText = await rightMenu.alertMsg.textContent();
        await assert.assertIsTruthy(alertText, "Error toast should appear when no team is selected");
        console.log(`IXHS-1198: Error toast displayed — "${alertText}"`);

        // Cancel the form to clean up
        await rightMenu.closeCreateAssistantForm();
      }
    );
  }
);
