/**
 * @module Admin Center - Teams - Add and Remove Team Member
 *
 * Smoke and regression tests for the Add Team Member modal in Admin Center.
 * Covers adding a new member, verifying they appear in the list, and cleanup.
 * Also covers the duplicate-member validation flow.
 *
 * Automation Story: IXHS-6585
 *
 * Test Cases Covered:
 *  - IXHS-2398: verify 'user already exists' indication when adding an existing team member
 */
import { test } from "../../../fixtures/admin-center.fixture";

test.describe("Admin Center - Teams - Add and Delete Team Member", { tag: ["@adminCenterSmoke"] }, () => {
  const teamName = "IXHE-QA-Test1";
  let firstMemberEmail;

  test.beforeEach(async ({ adminCenterLoginPage, teamSelection }) => {
    await adminCenterLoginPage.navigateToAdminLogin();
    console.log("➡ Searching and selecting team...");
    await teamSelection.searchAndSelectTeam(teamName);
  });

  test.afterEach(async ({ teamMembersPage }) => {
    if (!firstMemberEmail) {
      return;
    }
    try {
      await teamMembersPage.deleteMember(firstMemberEmail);
    } catch (e) {
      console.warn(`Cleanup: could not delete member "${firstMemberEmail}":`, e.message);
    } finally {
      firstMemberEmail = undefined;
    }
  });

  test("Add new member, verify, and delete", async ({ teamMembersPage, addTeamMembers, assert }) => {
    await teamMembersPage.openAddTeamMember();

    console.log("➡ Adding new member to team...");
    firstMemberEmail = await addTeamMembers.addNewMemberToTeam("Admin");

    const foundMember = await teamMembersPage.searchTeamMember(firstMemberEmail);
    await assert.assertTrue(foundMember, `Expected member in search results for ${firstMemberEmail}`);
  });
});

test.describe(
  "Admin Center - Teams - Add Team Member — Duplicate Validation",
  { tag: ["@adminCenterRegression", "@feature=adminCenter-add-teams"] },
  () => {
    const teamName = "IXHE-QA-Test1";
    // This email belongs to a known existing member of IXHE-QA-Test1.
    // The Add Team Member modal pre-excludes current team members from available users,
    // so searching by this email should yield "(No users available)".
    const existingMemberEmail = "sathyaraj.vadivel@concentrix.com";

    test.beforeEach(async ({ adminCenterLoginPage, teamSelection }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await teamSelection.searchAndSelectTeam(teamName);
    });

    test(
      "IXHS-2398: verify 'user already exists' indication when adding an existing team member",
      { tag: ["@IXHS-6585"] },
      async ({ teamMembersPage, addTeamMembers, assert }) => {
        await teamMembersPage.openAddTeamMember();

        try {
          // Search for an email that is already a member of this team.
          // The modal pre-filters available users: existing members are excluded.
          // Searching for their email should return 0 matches — indicated by "(No users available)".
          await addTeamMembers.searchInput.waitFor({ state: "visible" });
          await addTeamMembers.searchInput.fill(existingMemberEmail);
          await addTeamMembers.searchButton.click();

          const isVisible = await addTeamMembers.isNoUsersAvailableVisible();
          await assert.assertTrue(
            isVisible,
            "Existing team member should not be in available users list — '(No users available)' must be shown"
          );

          console.log("✅ IXHS-2398: '(No users available)' shown for existing team member");
        } finally {
          await addTeamMembers.closeModal();
        }
      }
    );
  }
);
