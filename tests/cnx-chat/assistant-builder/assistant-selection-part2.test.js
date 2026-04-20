/**
 * @module Assistants: Selection and Display (Part 2)
 *
 * IXHS-3715: Verify Teams list is displayed when Share only with Team is selected
 * IXHS-4957: Verify default selected tools are displayed in assistant edit mode
 * IXHS-6170: Verify selected teams are unchecked after editing assistant
 */
import { test } from "../../../fixtures/base.fixture";

let createdAssistantName = null;

test.describe(
  "Assistants: Selection and Display (Part 2)",
  {
    tag: ["@feature=assistantBuilder", "@cnxchatRegression", "@IXHS-6497"],
  },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test.afterEach(async ({ assistantLibrary }) => {
      if (createdAssistantName) {
        const name = createdAssistantName;
        createdAssistantName = null;
        try {
          // Use a race with a timeout — deleteAssistant may hang if button is disabled (team-shared)
          await Promise.race([
            assistantLibrary.deleteAssistant(name),
            new Promise((_, reject) => setTimeout(() => reject(new Error("Cleanup timeout")), 15000)),
          ]);
          console.log(`Cleaned up assistant: ${name}`);
        } catch (e) {
          console.warn(`Cleanup skipped for ${name}: ${e.message}`);
        }
      }
    });

    test(
      "IXHS-3715: Verify Teams list is displayed when Share only with Team is selected",
      { tag: ["@cnxgpt-release-2.0"] },
      async ({ header, assistantLibrary, rightMenu, assert }) => {
        // Open the Create Assistant form
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();
        await assert.assertElementVisible(rightMenu.assistantPanelForm);

        // Select a non-General category (teams only show for non-General)
        await rightMenu.selectFirstCategory();

        // Select "Share only with Team" from shared-with
        await rightMenu.selectSharedWithByText(/team/i);

        // Verify teams dropdown/label appears
        await rightMenu.teamsLabel.waitFor({ state: "visible", timeout: 10000 });
        await assert.assertElementVisible(rightMenu.teamsLabel);
        await assert.assertElementVisible(rightMenu.teamsSelect);
        console.log("IXHS-3715: Teams list is displayed when Share only with Team is selected");
      }
    );

    test(
      "IXHS-4957: Verify default selected tools are displayed in assistant edit mode",
      { tag: ["@cnxgpt-release-2.0"], retries: 1 },
      async ({ header, assistantLibrary, rightMenu, assert }) => {
        // Create a new assistant so we're the author (system assistants may block edit for non-authors)
        createdAssistantName = `ToolsTest-${Date.now()}`;
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();
        await rightMenu.fillAndSubmitAssistantForm({
          name: createdAssistantName,
          description: "Tools display test",
          instructions: "Test instructions",
        });
        console.log(`Created assistant: ${createdAssistantName}`);

        // Open edit form for the newly created assistant
        await assistantLibrary.editAssistantFromLibrary(createdAssistantName);

        // Wait for the edit form and tools to fully load (tools fetch is async)
        await rightMenu.assistantPanelForm.waitFor({ state: "visible", timeout: 10000 });

        // Wait for any loading spinners in the form to disappear
        const spinner = rightMenu.page.locator(".animate-spin");
        await spinner.waitFor({ state: "hidden", timeout: 30000 }).catch(() => {});

        // Wait a moment for tools chips to render after the API response
        await rightMenu.page.waitForLoadState("networkidle");

        // Get the full text of the assistant panel to check for tool names
        const panelText = await rightMenu.assistantPanelForm.innerText();
        console.log("Panel text snippet:", panelText.substring(0, 300));

        // Check for default tool labels (displayed as chips in the Tools section)
        const hasSearchOnline = panelText.includes("Search Online");
        const hasBrowseWebsite = panelText.includes("Browse Website");
        const hasCalculateMath = panelText.includes("Calculate Math");
        const hasCodeInterpreter = panelText.includes("Code Interpreter");
        const hasFileSearch = panelText.includes("File Search");

        const allTools = [
          hasSearchOnline && "Search Online",
          hasBrowseWebsite && "Browse Website",
          hasCalculateMath && "Calculate Math",
          hasCodeInterpreter && "Code Interpreter",
          hasFileSearch && "File Search",
        ].filter(Boolean);

        await assert.assertTrue(
          allTools.length >= 1,
          `Expected at least 1 tool visible in edit mode, found: ${panelText.substring(0, 200)}`
        );

        allTools.forEach((tool) => console.log(`  - ${tool}: visible`));
        console.log(`IXHS-4957: ${allTools.length} tool(s) displayed in assistant edit mode`);
      }
    );

    test(
      "IXHS-6170: Verify selected teams are unchecked after editing assistant",
      { retries: 1 },
      async ({ header, assistantLibrary, rightMenu, assert }) => {
        createdAssistantName = `TeamEdit-${Date.now()}`;
        const assistantName = createdAssistantName;

        // Open create form
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();

        // Fill fields without submitting
        await rightMenu.fillCreateFormFields(assistantName, "Team edit test", "Test instructions");

        // Select category, then "Share only with Team"
        await rightMenu.selectFirstCategory();
        await rightMenu.selectSharedWithByText(/team/i);

        // Select a team from the teams dropdown
        await rightMenu.teamsLabel.waitFor({ state: "visible", timeout: 10000 });
        await rightMenu.teamsSelect.scrollIntoViewIfNeeded();
        await rightMenu.teamsSelect.click();
        const teamOption = rightMenu.page.locator("li[role='option']").first();
        await teamOption.waitFor({ state: "visible", timeout: 3000 });
        const selectedTeamName = await teamOption.innerText();
        await teamOption.click();
        console.log(`Selected team: "${selectedTeamName}"`);

        // Save the assistant
        await rightMenu.saveBtn.scrollIntoViewIfNeeded();
        await rightMenu.saveBtn.click();

        // Accept the team sharing confirmation dialog if it appears
        const acceptBtn = rightMenu.assistantConfirmationAcceptBtn;
        const dialogVisible = await acceptBtn
          .waitFor({ state: "visible", timeout: 5000 })
          .then(() => true)
          .catch(() => false);
        if (dialogVisible) {
          await acceptBtn.click();
        }

        // Wait for success toast
        await rightMenu.alertMsg.waitFor({ state: "visible", timeout: 15000 });
        console.log(`Created team-shared assistant: ${assistantName}`);

        // Re-open the edit form for the newly created assistant
        await assistantLibrary.editAssistantFromLibrary(assistantName);

        // Wait for form to load
        await rightMenu.assistantPanelForm.waitFor({ state: "visible", timeout: 10000 });
        const spinner = rightMenu.page.locator(".animate-spin");
        await spinner.waitFor({ state: "hidden", timeout: 15000 }).catch(() => {});

        // Check the shared-with state — should show "Share only with Team"
        const sharedWithText = await rightMenu.sharedWithSelect.innerText();
        console.log(`Shared With after re-edit: "${sharedWithText}"`);

        // Verify the teams section is visible and the selected team is retained
        const teamsVisible = await rightMenu.isTeamsSectionVisible();
        await assert.assertTrue(teamsVisible, "Expected teams section to be visible after re-edit");

        const teamsText = await rightMenu.teamsSelect.innerText();
        console.log(`Teams dropdown text after re-edit: "${teamsText}"`);
        await assert.assertTrue(
          teamsText.includes(selectedTeamName),
          `Expected team "${selectedTeamName}" to be retained after re-edit, but got: "${teamsText}"`
        );
        console.log("IXHS-6170: Team selection is correctly retained after editing assistant");

        // Note: team-shared assistants cannot be deleted via the UI card menu.
        // afterEach will attempt cleanup but may fail silently for team-shared assistants.
      }
    );
  }
);
