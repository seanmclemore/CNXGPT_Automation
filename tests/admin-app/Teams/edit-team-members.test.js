import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Admin Center - Teams - Edit Team Member Role",
  { tag: ["@adminCenterRegression", "@adminCenterSmoke"] },
  () => {
    const teamName = "IXHE-QA-Test1";
    let firstMemberEmail;
    let originalRole;

    test.beforeEach(async ({ adminCenterLoginPage, teamSelection, teamMembersPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await teamSelection.searchAndSelectTeam(teamName);

      // Get the first member's name and original role
      const firstMember = await teamMembersPage.getFirstMemberNameAndRole();
      firstMemberEmail = firstMember.email;
      originalRole = firstMember.role;

      // Change role for testing
      const newRole = originalRole === "Admin" ? "Member" : "Admin";
      await teamMembersPage.editMemberRoleByEmail(firstMemberEmail, newRole);
    });

    test.afterEach(async ({ teamMembersPage }) => {
      console.log("Reverting the role for: ", firstMemberEmail);
      await teamMembersPage.editMemberRoleByEmail(firstMemberEmail, originalRole);
    });

    test("IXHS-112: Verify first member role updated", async ({ teamMembersPage, assert }) => {
      const member = await teamMembersPage.getFirstMemberNameAndRole();
      console.log("Member after edit:", member);
      await assert.assertEquals(member.email, firstMemberEmail, "First member name should match");
      await assert.assertEquals(member.role, originalRole === "Admin" ? "Member" : "Admin", "Role should be updated");
    });
  }
);
