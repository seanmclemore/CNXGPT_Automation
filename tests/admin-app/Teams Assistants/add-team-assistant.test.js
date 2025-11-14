/**
 * @module Admin Center - Team Assistant
 *
 * This module includes test cases of show/hide and verify Approved/Pending Count, Active/New Assistant Row Count and Active/New Assistant Tab Count
 *
 * The test suite includes:
 *
 * 1. **Setup**: Initializes a session, pages and components before each test.
 *
 * 2. **Test Cases Covered**:
 *    - Checks for Show/Hide column names in Team Assistant page
 *    - Verifies Approve/Pending Asssistant count and Active/New Assistant tab count with Active/New Assistant row count in Team Assistant page
 *
 * @author Lalitha
 */

import { test } from "../../../fixtures/admin-center.fixture";
import { console } from "inspector";

test.describe(
  "Admin center - Team Assistant - Show/Hide, Approve/Pending Assistant Count",
  { tag: ["@feature=adminCenter-add-teams-assistants", "@adminCenterRegression"] },
  async () => {
    const teamName = "IXHE-QA-Test1";
    const columnNames = ["AssistantDescription", "CreatedBy", "CreatedAt", "TeamReviewer", "TeamReviewedDate"];
    const columnTitles = ["Description", "Created by", "Created on", "Reviewer", "Review Date"];
    const hideStatus = "Hide";
    const showStatus = "Show";
    const newAssistant = "New assistants";
    const activeAssistant = "Active assistants";

    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel, teamAssistantsPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterLeftPanel.clickOnTeamAssistantMenu();
      await teamAssistantsPage.clickOnTeamFromList(teamName);
    });

    test.afterEach(async ({ adminTab }) => {
      await adminTab.close();
    });

    test(
      "HGPT 653-657 - Show/Hide all column names in Team Assistant page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ adminCenterTeamPage, assert }) => {
        //Hide all the column names
        await adminCenterTeamPage.validateCheckboxes(columnNames);
        await adminCenterTeamPage.showOrHide(false, columnNames);
        for (const columnName of columnTitles) {
          const columnHeaderLocator = await adminCenterTeamPage.getColumnHeaderLocator(hideStatus, columnName);
          await assert.assertElementNotVisible(columnHeaderLocator);
        }

        await adminCenterTeamPage.showOrHide(true, columnNames);
        for (const columnName of columnTitles) {
          const columnHeaderLocator = await adminCenterTeamPage.getColumnHeaderLocator(showStatus, columnName);
          console.log(columnHeaderLocator);
          await assert.assertElementContainsText(columnHeaderLocator, columnName);
        }
      }
    );

    test(
      "BUG-2728: IXHS-2630 - HGPT 114,765- Verify Approved Count, Active Assistant Row Count and Active Assistant Tab Count",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ teamAssistantsPage, assert }) => {
        // Get tab count
        const assistantTabCount = await teamAssistantsPage.teamAssistanttab(activeAssistant);

        // Set pagination to show all items
        await teamAssistantsPage.paginationItemsPerPage(activeAssistant, assistantTabCount + 2, assistantTabCount);

        // Get actual row count from DOM
        const actualAssistantCount = await teamAssistantsPage.getAssistantRowCount(activeAssistant);

        // Assert row count vs approved count
        await assert.assertEquals(
          actualAssistantCount,
          assistantTabCount,
          `Mismatch: actual assistant row count (${actualAssistantCount}) does not match active assistant tab count (${assistantTabCount})`
        );
      }
    );
    test(
      "BUG-2728: IXHS-2630 - HGPT 536,766 - Verify Pending Count, New Assistant Row Count and New Assistant Tab Count",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ teamAssistantsPage, assert }) => {
        // Switch to "New assistants" tab and get tab count
        const newAssistantTabCount = await teamAssistantsPage.teamAssistanttab(newAssistant);

        // Adjust pagination to show all rows
        await teamAssistantsPage.paginationItemsPerPage(newAssistant, newAssistantTabCount + 2, newAssistantTabCount);
        // Get actual row count
        const actualNewAssistantCount = await teamAssistantsPage.getAssistantRowCount(newAssistant);

        // Assert row count matches tab count
        await assert.assertEquals(
          actualNewAssistantCount,
          newAssistantTabCount,
          `Mismatch: actual new assistant row count (${actualNewAssistantCount}) does not match new assistant tab count (${newAssistantTabCount})`
        );
      }
    );
  }
);
