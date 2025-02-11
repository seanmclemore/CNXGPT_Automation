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

import { test } from "@playwright/test";
import { PageFactory } from "../../components/pageFactory";
import { Assertions } from "../../utils/assertions";
import { console } from "inspector";

test.describe(
  "Admin center - Team Assistant - Show/Hide, Approve/Pending Assistant Count",
  { tag: ["@feature=adminCenter-add-teams-assistants", "@adminCenterRegression"] },
  async () => {
    let page;
    let adminCenterloginPage;
    let adminCenterTeamPage;
    let adminCenterLeftPanelPage;
    let factory;
    let assert;
    let adminCenterTeamAssistantsPage;
    const teamName = "QAAssistantTest";
    const columnNames = ["AssistantDescription", "CreatedBy", "CreatedOn", "TeamReviewer", "TeamReviewedDate"];
    const columnTitles = ["Description", "Created by", "Created on", "Reviewer", "Review Date"];
    const hideStatus = "Hide";
    const showStatus = "Show";
    const approveText = "Approved:";
    const pendingText = "Pending:";
    const approveIndexToExtract = 1;
    const pendingIndexToExtract = 2;
    const newAssistant = "New assistants";
    const activeAssistant = "Active assistants";

    test.beforeEach(async ({ page: p }) => {
      page = p;
      factory = new PageFactory(page);
      adminCenterloginPage = factory.createPage("adminCenterlogin");
      adminCenterTeamPage = factory.createPage("adminCenterTeams");
      adminCenterLeftPanelPage = factory.createComponent("adminCenterLeftPanel");
      adminCenterTeamAssistantsPage = factory.createPage("teamAssistantPage");
      assert = new Assertions(page);

      await adminCenterloginPage.navigateToAdminLogin();
      await adminCenterLeftPanelPage.clickOnTeamAssistantMenu();
      await adminCenterTeamAssistantsPage.clickOnTeamFromList(teamName);
    });

    test.afterEach(async () => {
      await page.close();
    });

    test(
      "HGPT 653-657 - Show/Hide all column names in Team Assistant page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async () => {
        //Hide all the column names
        await adminCenterTeamPage.selectClearCheck();
        await adminCenterTeamPage.showOrHide(false, columnNames);
        for (const columnName of columnTitles) {
          const columnHeaderLocator = await adminCenterTeamPage.getColumnHeaderLocator(hideStatus, columnName);
          await assert.assertElementNotVisible(columnHeaderLocator);
        }

        //Show all the column names
        await adminCenterTeamPage.selectClearCheck();
        await adminCenterTeamPage.showOrHide(true, columnNames);
        for (const columnName of columnTitles) {
          const columnHeaderLocator = await adminCenterTeamPage.getColumnHeaderLocator(showStatus, columnName);
          console.log(columnHeaderLocator);
          await assert.assertElementContainsText(columnHeaderLocator, columnName);
        }
      }
    );

    test(
      "HGPT 114,765- Verify Approved Count, Active Assistant Row Count and Active Assistant Tab Count",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async () => {
        const assistantTabCount = await adminCenterTeamAssistantsPage.teamAssistanttab(activeAssistant);
        const { actualAssistantCount, assistantCount } =
          await adminCenterTeamAssistantsPage.approveOrPendingAssistantCount(approveText, approveIndexToExtract);
        await assert.assertEquals(actualAssistantCount, assistantCount);
        await assert.assertEquals(actualAssistantCount, assistantTabCount);
      }
    );

    test(
      "HGPT 536,766- Verify Pending Count, New Assistant Row Count and New Assistant Tab Count",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async () => {
        const assistantTabCount = await adminCenterTeamAssistantsPage.teamAssistanttab(newAssistant);
        const { actualAssistantCount, assistantCount } =
          await adminCenterTeamAssistantsPage.approveOrPendingAssistantCount(pendingText, pendingIndexToExtract);
        await assert.assertEquals(actualAssistantCount, assistantCount);
        await assert.assertEquals(actualAssistantCount, assistantTabCount);
      }
    );
  }
);
