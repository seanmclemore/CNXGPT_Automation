/**
 * @module Admin Center - Team -Validate Existing Team
 *
 * This module includes test cases in validating existing team
 *
 * The test suite includes:
 *
 * 1. **Setup**: Initializes a session, pages and components before each test.
 *
 * 2. **Test Cases Covered**:
 *    - **Team**: test covers edit single , multiple team member
 *  Show/Hide all column names and pagination functionalities
 *
 * @author Lalitha
 */
import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Admin center - Teams -Add Team module",
  { tag: ["@feature=adminCenter-add-teams", "@adminCenterRegression"] },
  async () => {
    const expectedRoleChange = "Admin";
    const hideStatus = "Hide";
    const showStatus = "Show";
    const columnNames = ["Email", "Role", "TokenBalance", "IsTokenRequestPending"];
    const columnTitles = ["Email", "Role", "Token Balance", "Token Request Pending"];

    test.beforeEach(async ({ adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
    });

    test.afterEach(async ({ adminTab }) => {
      await adminTab.close();
    });

    test(
      "HGPT 112 - Edit a Team Member",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ teamAssistantsPage, adminCenterTeamPage, adminTab, assert }) => {
        await teamAssistantsPage.clickOnTeamFromList("IXHE-QA-Test1");
        const rowno = 1;
        await adminCenterTeamPage.selectClearCheck();
        await adminCenterTeamPage.editSingleTeamMember();
        const teamUpdate = adminTab.getByText("Team Member Updated");
        await assert.assertElementVisible(teamUpdate);
        const actualRoleChange = await adminCenterTeamPage.fetchTableCellData(rowno);
        await assert.assertEquals(expectedRoleChange, actualRoleChange);
      }
    );

    test("HGPT 677 - Edit multiple Team Members", async ({
      teamAssistantsPage,
      adminCenterTeamPage,
      adminTab,
      assert,
    }) => {
      const rowno1 = 2;
      const rowno2 = 2;
      await teamAssistantsPage.clickOnTeamFromList("IXHE-QA-Test1");
      await adminCenterTeamPage.editMultipleTeamMember();
      const teamUpdate = adminTab.getByText("Team Member Updated");
      await assert.assertElementVisible(teamUpdate);
      const actualRoleChangeFirstRow = await adminCenterTeamPage.fetchTableCellData(rowno1);
      await assert.assertEquals(expectedRoleChange, actualRoleChangeFirstRow);
      const actualRoleChangeSecondRow = await adminCenterTeamPage.fetchTableCellData(rowno2);
      await assert.assertEquals(expectedRoleChange, actualRoleChangeSecondRow);
    });

    test("HGPT 649,652 - Show/Hide all column names in Teams page", async ({
      teamAssistantsPage,
      adminCenterTeamPage,
      assert,
    }) => {
      await teamAssistantsPage.clickOnTeamFromList("IXHE-QA-Test1");
      //Hide all the column names
      await adminCenterTeamPage.validateCheckboxes(columnNames);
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
    });

    test("HGPT 538,539- Pagination", async ({ teamAssistantsPage, adminTab, adminCenterTeamPage, assert }) => {
      await teamAssistantsPage.clickOnTeamFromList("IXHE-QA-Test1");
      const expectedPageItemsOne = 2;
      const expectedPageItemsTwo = 2;
      console.log("Pagination Test ");
      const nextButton = 'role=button[name="Next"]';
      const prevButton = 'role=button[name="Previous"]';
      const nextBtnResult = await adminCenterTeamPage.checkPaginationAndGetRowCount(adminTab, nextButton);
      await assert.assertEquals(expectedPageItemsOne, nextBtnResult.finalCount);
      const previousBtnResult = await adminCenterTeamPage.checkPaginationAndGetRowCount(adminTab, prevButton);
      await assert.assertEquals(expectedPageItemsTwo, previousBtnResult.finalCount);
    });
  }
);
