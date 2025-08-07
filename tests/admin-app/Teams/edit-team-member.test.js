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

const memberList = ["Sathyaraj Vadivel", "Jozeph Bautista"];

test.describe(
  "Admin center - Teams -Add Team module",
  { tag: ["@feature=adminCenter-add-teams", "@adminCenterRegression"] },
  async () => {
    const expectedRoleChange = "Admin";

    test.beforeEach(async ({ adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
    });

    test.afterEach(async ({ adminCenterTeamPage, teamAssistantsPage, adminTab }) => {
      await adminTab.reload();
      await teamAssistantsPage.clickOnTeamFromList("IXHE-QA-Test1");
      await adminCenterTeamPage.selectClearCheck();

      for (const memberName of memberList) {
        console.log("Display memberName --", memberName);
        const memberCell = adminTab.getByText(memberName, { exact: true });

        const memberVisible = await memberCell.isVisible();
        if (memberVisible) {
          console.log(`Member ${memberName} already exists, removing...`);
          await adminCenterTeamPage.searchAndDeleteSingleTeamMember(memberName);
        } else {
          console.log(`Member ${memberName} not visible, proceeding to add...`);
        }
      }
      await adminTab.close();
    });

    test(
      "HGPT 112 - Edit a Team Member",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ teamAssistantsPage, adminCenterTeamPage, adminTab, assert }) => {
        await teamAssistantsPage.clickOnTeamFromList("IXHE-QA-Test1");
        const rowno = 1;
        const memberName = "Sathyaraj Vadivel";
        await adminCenterTeamPage.selectClearCheck();

        console.log("Display memberName --", memberName);
        const memberCell = adminTab.getByText(memberName).first();

        const memberVisible = await memberCell.isVisible();
        if (memberVisible) {
          console.log(`Member ${memberName} already exists, removing...`);
          await adminCenterTeamPage.searchAndDeleteSingleTeamMember(memberName);
        } else {
          console.log(`Member ${memberName} not visible, proceeding to add...`);
        }
        await adminCenterTeamPage.addTeamMemberButton();
        await adminCenterTeamPage.addTeamMember([memberName]);

        await adminCenterTeamPage.searchSingleTeamMember(memberName);
        await adminCenterTeamPage.editSingleTeamMember();
        const teamUpdate = adminTab.getByText("Team Member Updated");
        await teamUpdate.waitFor({ state: "visible" });
        await assert.assertElementVisible(teamUpdate);
        const actualRoleChange = await adminCenterTeamPage.fetchTableCellData(rowno);
        await assert.assertEquals(expectedRoleChange, actualRoleChange);
      }
    );

    //this test has too many steps and needs to be refactored
    test.skip("HGPT 677 - Edit multiple Team Members", async ({
      teamAssistantsPage,
      adminCenterTeamPage,
      adminTab,
      assert,
    }) => {
      const rowno1 = 1;
      const rowno2 = 2;
      const memberRole = "Member";
      await teamAssistantsPage.clickOnTeamFromList("IXHE-QA-Test1");

      await adminCenterTeamPage.selectClearCheck();

      for (const memberName of memberList) {
        const memberCell = adminTab.getByText(memberName, { exact: true });

        const memberVisible = await memberCell.isVisible();
        if (memberVisible) {
          console.log(`Member ${memberName} already exists, removing...`);
          await adminCenterTeamPage.searchAndDeleteSingleTeamMember(memberName);
          await adminCenterTeamPage.addTeamMemberButton();
          await adminCenterTeamPage.addTeamMember([memberName]);
        } else {
          console.log(`Member ${memberName} not visible, proceeding to add...`);
          await adminCenterTeamPage.addTeamMemberButton();
          await adminCenterTeamPage.addTeamMember([memberName]);
        }
      }

      await adminCenterTeamPage.searchSingleTeamMember(memberRole);
      await adminCenterTeamPage.editMultipleTeamMember();
      const teamUpdate = adminTab.getByText("Team Member Updated");
      await assert.assertElementVisible(teamUpdate);
      const actualRoleChangeFirstRow = await adminCenterTeamPage.fetchTableCellData(rowno1);
      await assert.assertEquals(expectedRoleChange, actualRoleChangeFirstRow);
      const actualRoleChangeSecondRow = await adminCenterTeamPage.fetchTableCellData(rowno2);
      await assert.assertEquals(expectedRoleChange, actualRoleChangeSecondRow);
    });
  }
);
