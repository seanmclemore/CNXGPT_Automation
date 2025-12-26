import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Admin Center - Team members - Chat review",
  { tag: ["@adminCenterRegression", "@adminCenterSmoke"] },
  () => {
    const teamName = "IXHE-QA-Test1";
    let firstMemberEmail;

    test.beforeEach(async ({ adminCenterLoginPage, teamSelection, teamMembersPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await teamSelection.searchAndSelectTeam(teamName);

      const firstMember = await teamMembersPage.getFirstMemberNameAndRole();
      firstMemberEmail = firstMember.email;
    });

    test("IXHS-4030-4034: should open chat review page for first team member", async ({ teamMembersPage, assert }) => {
      const pageTitle = await teamMembersPage.openChatReviewByEmail(firstMemberEmail);

      await assert.assertElementContainsText(pageTitle, firstMemberEmail);
    });
  }
);
