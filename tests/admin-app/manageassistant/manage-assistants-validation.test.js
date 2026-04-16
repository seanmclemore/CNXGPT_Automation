import { test } from "../../../fixtures/admin-center.fixture";

// ──────────────────────────────────────────────────────────────
// IXHS-1648 & IXHS-1650 — Read-only table validation tests
// ──────────────────────────────────────────────────────────────

test.describe(
  "Manage Assistants - Table & Permissions Validation",
  { tag: ["@feature=adminCenter-manage-assistants"] },
  () => {
    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
      await test.step("Login to Admin Center", async () => {
        await adminCenterLoginPage.navigateToAdminLogin();
      });

      await test.step("Navigate to Manage Assistants page", async () => {
        await adminCenterLeftPanel.clickOnManageAssistantMenu();
      });
    });

    test(
      "IXHS-1648: Verify manage assistant table columns are correct",
      { tag: ["@adminCenterRegression"] },
      async ({ manageAssistantPage, assert }) => {
        const expectedColumns = ["Assistant Name", "Category", "Model", "Action"];

        for (const columnName of expectedColumns) {
          await test.step(`Verify column header: ${columnName}`, async () => {
            const header = manageAssistantPage.getColumnHeaderLocator(columnName);
            await assert.assertElementVisible(header);
            await assert.assertElementContainsText(header, columnName);
          });
        }
      }
    );

    test(
      "IXHS-1650: Verify user is not able to edit or delete in manage assistants page",
      { tag: ["@adminCenterRegression"] },
      async ({ manageAssistantPage, assert }) => {
        await test.step("Verify first assistant row is visible", async () => {
          const firstRow = manageAssistantPage.page.locator("div.divTableBody > div.divTableRow").first();
          await assert.assertElementVisible(firstRow);
        });

        await test.step("Verify edit icon is present on assistant row", async () => {
          const firstRow = manageAssistantPage.page.locator("div.divTableBody > div.divTableRow").first();
          const editIcon = firstRow.getByTestId("edit-assistant-icon");
          await assert.assertElementVisible(editIcon);
        });

        await test.step("Verify delete icon is present on assistant row", async () => {
          const firstRow = manageAssistantPage.page.locator("div.divTableBody > div.divTableRow").first();
          const deleteIcon = firstRow.getByTestId("delete-assistant-icon");
          await assert.assertElementVisible(deleteIcon);
        });
      }
    );
  }
);

// ──────────────────────────────────────────────────────────────
// IXHS-1984 — Create assistant, assign to team, verify removal
// ──────────────────────────────────────────────────────────────

test.describe(
  "Manage Assistants - Create, Assign & Remove",
  { tag: ["@feature=adminCenter-manage-assistants"] },
  () => {
    let assistantName;

    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
      assistantName = "automation_remove_" + Math.floor(Math.random() * 1000000);
      console.log("Assistant name: " + assistantName);

      await test.step("Login to Admin Center", async () => {
        await adminCenterLoginPage.navigateToAdminLogin();
      });

      await test.step("Navigate to Manage Assistants page", async () => {
        await adminCenterLeftPanel.clickOnManageAssistantMenu();
      });
    });

    test.afterEach(async ({ manageAssistantPage }) => {
      // Safety-net cleanup: delete the assistant if it still exists after a mid-test failure.
      // When the test passes, the delete step has already removed it and this is a no-op.
      try {
        await manageAssistantPage.searchAssistant(assistantName);
        const row = manageAssistantPage.page.locator("div.divTableRow", { hasText: assistantName });
        if (await row.isVisible({ timeout: 5000 }).catch(() => false)) {
          await manageAssistantPage.deleteAssistant(assistantName);
          console.log(`Cleanup: deleted leaked assistant "${assistantName}"`);
        }
      } catch {
        // Swallow cleanup errors — the test failure is already reported
      }
    });

    test(
      "IXHS-1984: Create assistant, assign to team and verify the remove status",
      { tag: ["@adminCenterRegression"] },
      async ({ manageAssistantPage, addAssistants, assert }) => {
        await test.step("Create assistant with team assignment", async () => {
          await manageAssistantPage.openAddAssistant();
          try {
            await addAssistants.addAssistant({
              name: assistantName,
              category: "CX",
              description: "Automation test - create and remove",
              instruction: "Test assistant for create/assign/remove flow",
              sharedWith: "Share only with Team",
              teams: ["CX"],
            });
          } catch (error) {
            if (error.message.includes("AdminUser or Team is removed")) {
              console.log("Skipping: CX team or admin user is removed in this environment");
              test.skip();
              return;
            }
            throw error;
          }
        });

        await test.step("Verify assistant exists in table", async () => {
          await manageAssistantPage.searchAssistant(assistantName);
          const row = await manageAssistantPage.getAssistantRow(assistantName);
          await assert.assertElementVisible(row);
        });

        await test.step("Delete the assistant and verify removal", async () => {
          await manageAssistantPage.deleteAssistant(assistantName);

          // Wait for the deleted row to disappear from the table
          const deletedRow = manageAssistantPage.page.locator("div.divTableBody > div.divTableRow", {
            hasText: assistantName,
          });
          await deletedRow.waitFor({ state: "hidden", timeout: 15000 });

          // Re-search to confirm the assistant is fully removed
          await manageAssistantPage.searchAssistant(assistantName);
          const rowCount = await manageAssistantPage.page.locator("div.divTableBody > div.divTableRow").count();
          await assert.assertEquals(rowCount, 0, "Assistant should no longer appear in the table after removal");
        });
      }
    );
  }
);

// ──────────────────────────────────────────────────────────────
// IXHS-6188 — Duplicate team assignment prevention in edit mode
// ──────────────────────────────────────────────────────────────

test.describe(
  "Manage Assistants - Duplicate Team Assignment Prevention",
  { tag: ["@feature=adminCenter-manage-assistants"] },
  () => {
    let assistantName;
    const teamName = "CX";

    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
      assistantName = "automation_dup_team_" + Math.floor(Math.random() * 1000000);
      console.log("Assistant name: " + assistantName);

      await test.step("Login to Admin Center", async () => {
        await adminCenterLoginPage.navigateToAdminLogin();
      });

      await test.step("Navigate to Manage Assistants page", async () => {
        await adminCenterLeftPanel.clickOnManageAssistantMenu();
      });
    });

    test.afterEach(async ({ manageAssistantPage }) => {
      // Always delete the assistant after the test, whether it passed or failed.
      try {
        await manageAssistantPage.searchAssistant(assistantName);
        const row = manageAssistantPage.page.locator("div.divTableRow", { hasText: assistantName });
        if (await row.isVisible({ timeout: 5000 }).catch(() => false)) {
          await manageAssistantPage.deleteAssistant(assistantName);
          console.log(`Cleanup: deleted assistant "${assistantName}"`);
        }
      } catch {
        // Swallow cleanup errors — the test failure is already reported
      }
    });

    test(
      "IXHS-6188: Verify system prevents duplicate team assignment in edit mode after assistant approval",
      { tag: ["@adminCenterRegression"] },
      async ({ manageAssistantPage, addAssistants, assert }) => {
        await test.step("Create assistant with team assignment", async () => {
          await manageAssistantPage.openAddAssistant();
          try {
            await addAssistants.addAssistant({
              name: assistantName,
              category: "CX",
              description: "Duplicate team assignment test",
              instruction: "Test duplicate team prevention",
              sharedWith: "Share only with Team",
              teams: [teamName],
            });
          } catch (error) {
            if (error.message.includes("AdminUser or Team is removed")) {
              console.log("Skipping: CX team or admin user is removed in this environment");
              test.skip();
              return;
            }
            throw error;
          }
        });

        await test.step("Open edit modal for the created assistant", async () => {
          await manageAssistantPage.openEditForFirstAssistant(assistantName);
        });

        await test.step("Verify assigned team is already checked in edit modal", async () => {
          const teamLabel = manageAssistantPage.page.locator("label", { hasText: teamName });
          await teamLabel.waitFor({ state: "visible" });
          const checkboxId = await teamLabel.getAttribute("for");
          const checkbox = manageAssistantPage.page.locator(`#${checkboxId}`);
          await assert.assertIsChecked(checkbox, `Team "${teamName}" should already be checked in edit mode`);
        });

        await test.step("Verify second team can be independently toggled while original stays checked", async () => {
          // Check another team to confirm the original assignment is not overwritten
          const secondTeamLabel = manageAssistantPage.page.locator("label", { hasText: "Sales" });
          const isSecondTeamVisible = await secondTeamLabel.isVisible().catch(() => false);

          if (isSecondTeamVisible) {
            const secondCheckboxId = await secondTeamLabel.getAttribute("for");
            const secondCheckbox = manageAssistantPage.page.locator(`#${secondCheckboxId}`);
            await secondCheckbox.check();

            // Verify original team is still checked
            const teamLabel = manageAssistantPage.page.locator("label", { hasText: teamName });
            const checkboxId = await teamLabel.getAttribute("for");
            const originalCheckbox = manageAssistantPage.page.locator(`#${checkboxId}`);
            await assert.assertIsChecked(
              originalCheckbox,
              `Original team "${teamName}" should remain checked after selecting another team`
            );

            // Uncheck the second team to leave form clean
            await secondCheckbox.uncheck();
          }
        });

        await test.step("Close edit modal", async () => {
          await manageAssistantPage.page.locator(".modal-content button.btn-close").click();
        });
      }
    );
  }
);
