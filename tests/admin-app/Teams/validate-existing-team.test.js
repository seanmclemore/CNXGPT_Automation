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

//High risk test case,performing bulk edit
test.skip(
  "Admin center - Teams -Add Team module",
  { tag: ["@feature=adminCenter-add-teams", "@adminCenterRegression"] },
  async () => {
    test.describe.configure({ mode: "serial" });

    const expectedRoleChange = "Admin";
    const columnNames = ["Email", "Role", "TokenBalance", "IsTokenRequestPending"];
    const columnTitles = ["Email", "Role", "Token Balance", "Token Request Pending"];

    test.beforeEach(async ({ adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
    });

    test("IXHS-677 - Edit multiple Team Members", async ({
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

    test("IXHS-649,652 - Show/Hide all column names in Teams page", async ({
      teamAssistantsPage,
      adminCenterTeamPage,
      assert,
    }) => {
      await teamAssistantsPage.clickOnTeamFromList("IXHE-QA-Test1");

      // Hide all columns
      await adminCenterTeamPage.validateCheckboxes(columnNames);
      await adminCenterTeamPage.showOrHide(false, columnNames);
      console.log("Validating columns are hidden");
      await validateColumnsVisibility(adminCenterTeamPage, columnNames, columnTitles, "Hide", assert);

      // Show all columns
      await adminCenterTeamPage.selectClearCheck();
      await adminCenterTeamPage.showOrHide(true, columnNames);
      console.log("Validating columns are visible");
      await validateColumnsVisibility(adminCenterTeamPage, columnNames, columnTitles, "Show", assert);
    });

    test("IXHS-538,539 - Pagination", async ({ teamAssistantsPage, adminTab, adminCenterTeamPage, assert }) => {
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

async function validateColumnsVisibility(pageObject, columnNames, columnTitles, showStatus, assert) {
  for (const columnName of columnTitles) {
    const locator = await pageObject.getColumnHeaderLocator(showStatus, columnName);
    if (showStatus === "Hide") {
      await assert.assertElementNotVisible(locator);
    } else if (showStatus === "Show") {
      await assert.assertElementContainsText(locator, columnName);
    }
  }
}
