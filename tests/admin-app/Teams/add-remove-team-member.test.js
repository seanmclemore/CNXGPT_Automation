import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Admin Center - Teams - Add and Delete Team Member",
  { tag: ["@adminCenterRegression", "@adminCenterSmoke"] },
  () => {
    const teamName = "IXHE-QA-Test1";
    let firstMemberName;

    test.beforeEach(async ({ adminCenterLoginPage, teamSelection }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      console.log("➡ Searching and selecting team...");
      await teamSelection.searchAndSelectTeam(teamName);
    });

    test.afterEach(async ({ teamMembersPage }) => {
      await teamMembersPage.deleteMember(firstMemberName);
    });

    test("Add new member, verify, and delete", async ({ teamMembersPage, addTeamMembers, assert }) => {
      await teamMembersPage.openAddTeamMember();

      console.log("➡ Adding new member to team...");
      firstMemberName = await addTeamMembers.addNewMemberToTeam("Admin");

      const foundMember = await teamMembersPage.searchTeamMember(firstMemberName);
      await assert.assertTrue(foundMember, `Expected one member in search results for ${firstMemberName}`);
    });
  }
);
