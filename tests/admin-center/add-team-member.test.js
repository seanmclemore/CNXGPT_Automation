/**
 * @module Admin Center - Team - Add Team Member
 *
 * This module includes test cases of Add , Rename and Delete team member
 *
 * The test suite includes:
 *
 * 1. **Setup**: Initializes a session, pages and components before each test.
 *
 * 2. **Test Cases Covered**:
 *    - **Team**: checks whether user is able to add , rename and delete team members functionalities
 *
 * @author Lalitha
 */

import { test } from "@playwright/test";
import { PageFactory } from "../../components/pageFactory";
import { Assertions } from "../../utils/assertions";

test.describe(
  "Admin center - Teams - Add Team Member module",
  { tag: ["@feature=adminCenter-add-teams-members", "@adminCenterRegression"] },
  async () => {
    let page;
    let adminCenterloginPage;
    let adminCenterTeamPage;
    let factory;
    let assert;
    const randomNum = Math.floor(Math.random() * 1000);
    const teamName = `QA-NewTeam${randomNum}`;
    const expectedRoleChange = "Admin";
    const teamMembers = ["Naga Preethi K", "S. Lalitha .", "Sean McLemore", "Sumit Agrawal"];
    const hideStatus = "Hide";
    const showStatus = "Show";
    const columnNames = ["Email", "Role", "TokenBalance", "IsTokenRequestPending"];
    const columnTitles = ["Email", "Role", "Token Balance", "Token Request Pending"];

    test.beforeEach(async ({ page: p }) => {
      page = p;
      factory = new PageFactory(page);
      adminCenterloginPage = factory.createPage("adminCenterlogin");
      adminCenterTeamPage = factory.createPage("adminCenterTeams");
      assert = new Assertions(page);

      await adminCenterloginPage.navigateToAdminLogin();

      //Precondition - Add Team

      await adminCenterTeamPage.addTeam(teamName);
      const teamVerify = page.locator("text=Team " + teamName + " created.");
      await assert.assertElementVisible(teamVerify);
      await page.reload();
      const teamIsVisible = page.getByText(teamName, { exact: true });
      await assert.assertElementVisible(teamIsVisible);
      console.log("Added team Test passed");

      //HGPT - 401,115- Precondition - Add Team Member
      await adminCenterTeamPage.selectNewTeamName(teamName);
      await adminCenterTeamPage.addTeamMemberButton();
      await adminCenterTeamPage.addTeamMember(teamMembers);
      const actualMembers = await adminCenterTeamPage.captureTeamNameFromTable();
      console.log(actualMembers);
      await assert.assertArrayContainsAllElements(actualMembers, teamMembers);
      console.log("Added team members Test passed");
    });

    test.afterEach(async () => {
      //Precondition -HGPT -113- Delete Team
      await adminCenterTeamPage.goBack();
      await adminCenterTeamPage.selectNewTeamName(teamName);
      await adminCenterTeamPage.deleteTeam(teamName);
      const deleteVerify = page.getByText(teamName + " was deleted.");
      await assert.assertElementVisible(deleteVerify);
      const teamNotVisible = page.getByText(teamName, { exact: true });
      await assert.assertElementNotVisible(teamNotVisible);
      await page.close();
    });

    test("HGPT 538,539- Pagination", async () => {
      const expectedRowCount = 2;
      console.log("Pagination Test ");
      const nextButton = 'button.page-link:has-text("Next")';
      const prevButton = 'button.page-link:has-text("Previous")';
      const nextBtnResult = await adminCenterTeamPage.checkPaginationAndGetRowCount(page, nextButton);
      await assert.assertEquals(teamMembers.length, nextBtnResult.initialCount);
      await assert.assertEquals(expectedRowCount, nextBtnResult.finalCount);
      const previousBtnResult = await adminCenterTeamPage.checkPaginationAndGetRowCount(page, prevButton);
      await assert.assertEquals(expectedRowCount, previousBtnResult.finalCount);
    });

    test("HGPT 112 - Edit a Team Member", { tag: ["@adminCenterSmoke", "@productionSmoke"] }, async () => {
      const rowno = 1;
      await adminCenterTeamPage.editSingleTeamMember();
      const teamUpdate = page.getByText("Team Member Updated");
      await assert.assertElementVisible(teamUpdate);
      const actualRoleChange = await adminCenterTeamPage.fetchTableCellData(rowno);
      await assert.assertEquals(expectedRoleChange, actualRoleChange);
    });

    test("HGPT 677 - Edit multiple Team Members", async () => {
      const rowno1 = 1;
      const rowno2 = 2;
      await adminCenterTeamPage.editMultipleTeamMember();
      const teamUpdate = page.getByText("Team Member Updated");
      await assert.assertElementVisible(teamUpdate);
      const actualRoleChangeFirstRow = await adminCenterTeamPage.fetchTableCellData(rowno1);
      await assert.assertEquals(expectedRoleChange, actualRoleChangeFirstRow);
      const actualRoleChangeSecondRow = await adminCenterTeamPage.fetchTableCellData(rowno2);
      await assert.assertEquals(expectedRoleChange, actualRoleChangeSecondRow);
    });

    test("HGPT 117 - Delete Multiple Team Members", async () => {
      await adminCenterTeamPage.deleteMultipleTeamMember();
      //Todo - need to handle alert
      const deleteMembers = page.getByText("(2) Members Deleted");
      await assert.assertElementVisible(deleteMembers);
    });

    test("HGPT 111  - Delete Single Team Member", async () => {
      await adminCenterTeamPage.deleteSingleTeamMember();
      //Todo - need to handle alert
      const deleteMemberVerify = page.getByText("(1) Members Deleted");
      await assert.assertElementVisible(deleteMemberVerify);
    });

    test("HGPT 649,652 - Show/Hide all column names in Teams page", async () => {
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
    });
  }
);
