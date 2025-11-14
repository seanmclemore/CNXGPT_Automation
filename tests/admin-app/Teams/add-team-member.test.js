/**
 * @module Admin Center - Teams - Add Team Member
 *
 * Refactored to use reusable methods for:
 *  - Creating a new team
 *  - Adding team members
 *  - Validating members
 *  - Deleting members (single and multiple)
 *  - Cleaning up created teams
 *
 * @author Sean McLemore
 */

import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Admin Center - Teams - Add Team Member",
  { tag: ["@feature=adminCenter-add-teams-members", "@adminCenterRegression"] },
  () => {
    const randomNum = Math.floor(Math.random() * 1000);
    const teamName = `QA-NewTeam${randomNum}`;
    const teamMembers = ["Bharathsimha Koneti", "Sean McLemore", "S. Lalitha ."];

    // Reusable setup: login + create team + add members
    test.beforeEach(async ({ adminCenterLoginPage, adminCenterTeamPage, assert, adminTab }) => {
      console.log("➡ Setting up test preconditions...");

      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterTeamPage.createTeamAndVerify(teamName, assert);
      await adminTab.reload();
      await adminCenterTeamPage.selectNewTeamName(teamName);
      await adminCenterTeamPage.addMembersToTeam(teamName, teamMembers, assert);

      console.log("Setup complete: team and members ready");
    });

    // Cleanup after each test
    test.afterEach(async ({ adminCenterTeamPage, assert }) => {
      console.log("➡ Cleaning up created team...");
      await adminCenterTeamPage.deleteTeamAndVerify(teamName, assert);
      console.log("Cleanup complete");
    });

    // Main test
    test("HGPT 117,111 - Delete Single and Multiple Team Members", async ({ adminCenterTeamPage, assert }) => {
      console.log("➡ Verifying multiple member deletion...");
      await adminCenterTeamPage.deleteMultipleMembersAndVerify(assert);

      console.log("➡ Verifying single member deletion...");
      await adminCenterTeamPage.deleteSingleMemberAndVerify(assert);

      console.log("All member deletions verified successfully");
    });
  }
);
