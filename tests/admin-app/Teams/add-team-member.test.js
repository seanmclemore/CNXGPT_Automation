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

import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Admin center - Teams - Add Team Member module",
  { tag: ["@feature=adminCenter-add-teams-members", "@adminCenterRegression"] },
  async () => {
    const randomNum = Math.floor(Math.random() * 1000);
    const teamName = `QA-NewTeam${randomNum}`;
    const teamMembers = ["Bharathsimha Koneti", "Sean McLemore", "S. Lalitha ."];

    test.beforeEach(async ({ adminTab, adminCenterLoginPage, adminCenterTeamPage, assert }) => {
      await adminCenterLoginPage.navigateToAdminLogin();

      //Precondition - Add Team
      await adminCenterTeamPage.addTeam(teamName);
      const teamVerify = adminTab.locator("text=Team " + teamName + " created.");
      await assert.assertElementVisible(teamVerify);
      await adminTab.reload();
      const teamIsVisible = adminTab.getByText(teamName, { exact: true });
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

    test.afterEach(async ({ adminCenterTeamPage, adminTab, assert }) => {
      //Precondition -HGPT -113- Delete Team
      await adminCenterTeamPage.goBack();
      await adminCenterTeamPage.selectNewTeamName(teamName);
      await adminCenterTeamPage.deleteTeam(teamName);
      const deleteVerify = adminTab.getByText(teamName + " was deleted.");
      await assert.assertElementVisible(deleteVerify);
      const teamNotVisible = adminTab.getByText(teamName, { exact: true });
      await assert.assertElementNotVisible(teamNotVisible);
      await adminTab.close();
    });

    test("HGPT 117,111 - Delete Single and Multiple Team Members", async ({
      adminCenterTeamPage,
      adminTab,
      assert,
    }) => {
      await adminCenterTeamPage.deleteMultipleTeamMember();
      //Todo - need to handle alert
      const deleteMembers = adminTab.getByText("(2) Members Deleted");
      await assert.assertElementVisible(deleteMembers);

      //Delete Single Team Member"
      const deletedMember = await adminCenterTeamPage.deleteSingleTeamMember();
      //Todo - need to handle alert
      const deleteMemberVerify = adminTab.getByText(`${deletedMember} was deleted.`);
      await assert.assertElementVisible(deleteMemberVerify);
    });
  }
);
