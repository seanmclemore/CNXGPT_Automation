/**
 * @module Admin Center - Teams - Bulk Upload Members
 *
 * Verifies the Bulk Upload Members feature for adding team members via CSV upload.
 * Tests the 3-step modal flow: file upload → CSV analysis → Add Team Members.
 *
 * Automation Story: IXHS-6585
 *
 * Test Cases Covered:
 *  - IXHS-2395: verify 'Add Team Members' button appears after uploading CSV with eligible users
 */
import { test } from "../../../fixtures/admin-center.fixture";
import fs from "fs";
import path from "path";

test.describe(
  "Admin Center - Teams - Bulk Upload",
  { tag: ["@adminCenterRegression", "@feature=adminCenter-add-teams"] },
  () => {
    const teamName = "IXHE-QA-Test1";
    const TEST_DATA_DIR = path.resolve("test-data");

    test.beforeEach(async ({ adminCenterLoginPage, teamSelection }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await teamSelection.searchAndSelectTeam(teamName);
    });

    test(
      "IXHS-2395: verify 'Add Team Members' button appears after uploading CSV with eligible users",
      { tag: ["@IXHS-6585"] },
      async ({ bulkUpload, assert }) => {
        // Use the admin user's email — as a SuperAdmin they are typically not a regular
        // member of test teams, so they should be eligible to be added via BulkUpload.
        const testEmail = process.env.email || "";
        if (!testEmail) {
          console.log("ℹ️ IXHS-2395: no test email configured — skipping");
          test.skip(true, "Set email env var to a DB user not on the test team.");
          return;
        }

        // Create a temporary CSV file with the test user's email (comma-delimited format)
        const tempDir = path.join(TEST_DATA_DIR, `bulk-upload-temp-${Date.now()}`);
        fs.mkdirSync(tempDir, { recursive: true });
        const csvPath = path.join(tempDir, "bulk-upload-test.csv");
        fs.writeFileSync(csvPath, `Test User,${testEmail}\n`);

        try {
          await bulkUpload.openModal();
          await bulkUpload.uploadCSVFile(csvPath);
          await bulkUpload.waitForAnalysisStep();

          // If the test email is already a member of this team, Step 3 won't show the
          // "Add Team Members" button (no eligible users found).
          const isAlreadyMember = await bulkUpload.isAlreadyMemberErrorVisible();
          if (isAlreadyMember) {
            console.log("ℹ️ IXHS-2395: test email is already a team member");
            return;
          }

          const addTeamMembersButton = await bulkUpload.waitForAddTeamMembersButton();
          await assert.assertElementVisible(addTeamMembersButton);
          console.log("✅ IXHS-2395: 'Add Team Members' button visible after CSV upload with eligible users");
        } finally {
          await bulkUpload.closeModal();
          fs.rmSync(tempDir, { recursive: true, force: true });
        }
      }
    );
  }
);
