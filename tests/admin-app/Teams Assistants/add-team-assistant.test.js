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
    const approveText = "Approved:";
    const pendingText = "Pending:";
    const approveIndexToExtract = 1;
    const pendingIndexToExtract = 2;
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
        const assistantTabCount = await teamAssistantsPage.teamAssistanttab(activeAssistant);
        const { actualAssistantCount, assistantCount } = await teamAssistantsPage.approveOrPendingAssistantCount(
          approveText,
          approveIndexToExtract
        );
        await assert.assertEquals(actualAssistantCount, assistantCount);
        await assert.assertEquals(actualAssistantCount, assistantTabCount);
      }
    );

    test(
      "BUG-2728: IXHS-2630 - HGPT 536,766- Verify Pending Count, New Assistant Row Count and New Assistant Tab Count",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ teamAssistantsPage, assert }) => {
        const assistantTabCount = await teamAssistantsPage.teamAssistanttab(newAssistant);
        const { actualAssistantCount, assistantCount } = await teamAssistantsPage.approveOrPendingAssistantCount(
          pendingText,
          pendingIndexToExtract
        );
        await assert.assertEquals(actualAssistantCount, assistantCount);
        await assert.assertEquals(actualAssistantCount, assistantTabCount);
      }
    );
  }
);
