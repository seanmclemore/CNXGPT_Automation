/**
 * @module Admin Center - Team -Add Team
 *
 * This module includes test cases of Add , Rename and Delete team
 *
 * The test suite includes:
 *
 * 1. **Setup**: Initializes a session, pages and components before each test.
 *
 * 2. **Test Cases Covered**:
 *    - **Team**: checks whether user is able to add , rename and delete team functionalities
 *
 * @author Lalitha
 */
import { test } from "../../../fixtures/admin-center.fixture";
import { validateToastAlertMessage } from "../../../utils/e-alerts-helper";

test.describe(
  "Admin center - Teams -Add Team module",
  { tag: ["@feature=adminCenter-add-teams", "@adminCenterRegression"] },
  async () => {
    const randomNum = Math.floor(Math.random() * 1000);
    const teamName = `QA-NewTeam${randomNum}`;
    const renameTeam = `QA-RenameTeam${randomNum}`;
    const teamMembers = ["S. Lalitha .", "Bharathsimha Koneti"];

    test.beforeEach(async ({ adminTab, adminCenterLoginPage, adminCenterTeamPage, assert }) => {
      await adminCenterLoginPage.navigateToAdminLogin();

      //Precondition - Add Team
      await adminCenterTeamPage.addTeam(teamName);
      const teamVerify = await validateToastAlertMessage(adminTab, teamName + " created.");
      await assert.assertTrue(teamVerify);
      await adminTab.reload();
      const teamIsVisible = adminTab.getByText(teamName, { exact: true });
      await assert.assertElementVisible(teamIsVisible);
    });

    test.afterEach(async ({ adminCenterTeamPage, adminTab, assert }) => {
      //Precondition - Delete Team
      await adminCenterTeamPage.selectNewTeamName(renameTeam);
      await adminCenterTeamPage.deleteTeam(renameTeam);
      const validationMsg = renameTeam + " was deleted.";
      const deleteNotification = await validateToastAlertMessage(adminTab, validationMsg);
      await assert.assertTrue(deleteNotification);
      const teamNotVisible = adminTab.getByText(renameTeam, { exact: true });
      await assert.assertElementNotVisible(teamNotVisible);
      await adminTab.close();
    });

    test(
      "HGPT 829,110- Verify the count of member in Add Team Member and Rename Team",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ adminTab, adminCenterTeamPage, assert }) => {
        await adminCenterTeamPage.selectNewTeamName(teamName);
        await adminCenterTeamPage.addTeamMemberButton();
        const previousMemberCount = Number(await adminCenterTeamPage.captureTeamMemberCount());
        console.log("PreviousMemberCount-", previousMemberCount);
        await adminCenterTeamPage.addTeamMember(teamMembers);
        await adminCenterTeamPage.addTeamMemberButton();
        const updatedMemberCount = Number(await adminCenterTeamPage.captureTeamMemberCount());
        console.log("updatedMemberCount ", updatedMemberCount);
        await assert.assertEquals(updatedMemberCount, previousMemberCount - 2);
        await adminCenterTeamPage.cancelButton();
        await adminCenterTeamPage.goBack();
        await adminCenterTeamPage.selectNewTeamName(teamName);
        await adminCenterTeamPage.editTeam(renameTeam);
        const validationMsg = "Team " + renameTeam + " renamed.";
        const teamRenameVerify = await validateToastAlertMessage(adminTab, validationMsg);
        await assert.assertTrue(teamRenameVerify);
        const teamRenameIsVisible = adminTab.getByText(renameTeam, { exact: true });
        await assert.assertElementVisible(teamRenameIsVisible);
      }
    );
  }
);
