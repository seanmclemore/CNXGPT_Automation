/**
 * @module Admin Center - Teams - Sync Team Member Count
 *
 * Verifies the "Sync Members Count" feature on the Teams page (SuperAdmin button).
 *
 * Key insight: ModalBulkUploadTeamMembers calls AddManyTeamMembers (inserts UserTeam
 * documents) but its callback (RefreshTeamsPage) does NOT call UpdateTeamMemberCountAsync.
 * Therefore team.TotalMembers stays 0 after a bulk upload. Clicking "Sync Members Count"
 * triggers SyncTeamMembersCountAsync which re-aggregates UserTeam docs and writes the
 * correct count back to each Team document.
 *
 * Automation Story: IXHS-6585
 *
 * Test Cases Covered:
 *  - IXHS-2655: verify Sync Team Member Count refreshes and updates the screen
 */
import { test } from "../../../fixtures/admin-center.fixture";
import { expect } from "@playwright/test";
import fs from "fs";
import path from "path";

test.describe(
  "Admin Center - Teams - Sync Team Member Count",
  { tag: ["@adminCenterRegression", "@feature=adminCenter-add-teams"] },
  () => {
    let teamName;

    test.beforeEach(async ({ adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
    });

    test.afterEach(async ({ adminTab, adminURL, teamSelection, adminCenterTeamPage }) => {
      if (!teamName || !adminURL) {
        return;
      }
      try {
        await adminTab.goto(adminURL);
        await teamSelection.searchAndSelectTeam(teamName);
        await adminCenterTeamPage.deleteSelectedTeam();
        console.log(`Cleaned up team: ${teamName}`);
      } catch (e) {
        console.warn(`Cleanup: could not delete team "${teamName}":`, e.message);
      } finally {
        teamName = undefined;
      }
    });

    test(
      "IXHS-2655: verify Sync Team Member Count refreshes and updates the screen",
      { tag: ["@IXHS-6585"] },
      async ({ adminCenterTeamPage, teamSelection, bulkUpload, adminURL, adminTab }) => {
        const testEmail = process.env.email;

        teamName = `IXHS-2655-${Date.now()}`;
        const tempDir = path.join(path.resolve("test-data"), `sync-test-${Date.now()}`);
        fs.mkdirSync(tempDir, { recursive: true });
        const csvPath = path.join(tempDir, "sync-test.csv");
        fs.writeFileSync(csvPath, `Test User,${testEmail}\n`);

        try {
          // Step 1: Create a brand-new team — TotalMembers starts at 0 in MongoDB
          await adminCenterTeamPage.createTeam(teamName);
          console.log(`Created team: ${teamName}`);

          // Reload the Teams page so Blazor's post-creation RefreshTeamsPage re-render
          // has fully settled before we try to search. Without this, searchAndSelectTeam
          // waits on the search input during the in-flight re-render, causing a long delay.
          await adminTab.goto(adminURL);

          // Step 2: Select the team and add a member via bulk upload.
          // AddManyTeamMembers inserts UserTeam documents but the RefreshTeamsPage
          // callback does NOT call UpdateTeamMemberCountAsync, so team.TotalMembers
          // stays 0 in MongoDB after the upload.
          await teamSelection.searchAndSelectTeam(teamName);
          await bulkUpload.openModal();
          await bulkUpload.uploadCSVFile(csvPath);
          await bulkUpload.waitForAnalysisStep();

          const isAlreadyMember = await bulkUpload.isAlreadyMemberErrorVisible();
          if (isAlreadyMember) {
            console.warn("ℹ️ IXHS-2655: test email is already a team member — use a non-member email");
            return;
          }

          await bulkUpload.clickAddTeamMembers();

          // Wait for the Blazor RefreshTeamsPage callback to complete: the member row
          // should appear in the team detail table once GetTeamMembersAsync finishes.
          const memberRow = adminTab.locator(".divTableRow", { hasText: testEmail });
          await memberRow.waitFor({ state: "visible", timeout: 15000 });
          console.log("Member confirmed in team detail view after bulk upload");

          // Read TotalMembers before sync from the team detail header.
          // AddManyTeamMembers inserts UserTeam docs but does not call
          // UpdateTeamMemberCountAsync, so TotalMembers is still 0 in MongoDB.
          const countBeforeSync = await adminCenterTeamPage.getTeamDetailMemberCount();
          console.log(`TotalMembers before sync: ${countBeforeSync}`);

          // Step 3: Click "Sync Members Count" (SuperAdmin button in the page header).
          // The sync button is rendered above the view-mode conditional so it is
          // accessible without leaving the team detail view.
          // SyncTeamMembersCountAsync re-aggregates UserTeam docs per team and writes
          // the correct TotalMembers value back to each Team document in MongoDB,
          // then Blazor re-renders the header count in-place.
          await adminCenterTeamPage.clickSyncMemberCount();

          // BUG IXHS-8722: SyncTeamMembersCountAsync updates MongoDB but does not
          // update TeamSelected.TotalMembers in-memory nor trigger a Blazor re-render,
          // so the team detail header count stays at 0 after clicking sync.
          // Once fixed, the count should update in-place without a page reload.
          console.log("ℹ️ IXHS-8722: expecting sync to update count in-place (known bug — may fail)");
          const countAfterSync = await adminCenterTeamPage.getTeamDetailMemberCount(1);
          console.log(`TotalMembers after sync: ${countAfterSync}`);
          expect(countAfterSync).toBeGreaterThan(0);

          console.log(`✅ IXHS-2655: TotalMembers updated ${countBeforeSync} → ${countAfterSync} after sync`);
        } finally {
          fs.rmSync(tempDir, { recursive: true, force: true });
        }
      }
    );
  }
);
