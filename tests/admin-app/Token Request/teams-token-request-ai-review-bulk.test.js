/**
 * @module AdminCenter — Teams — Token Request — AI Review (bulk / multiple users)
 *
 * E2E coverage of the bulk "Request Tokens for Selected" flow: the admin selects
 * multiple team members with zero tokens, provides a single business justification,
 * and TokenReviewService runs the LLM for each member independently. Approved
 * members get tokens immediately; rejected members land on the Pending Token
 * Requests page tagged with "REJECTED:" in AIReviewResult.
 *
 * Test data dependency: team must have ≥ 2 members with TokenBalance = 0 and
 * IsTokenRequestPending = false. Tests skip otherwise.
 *
 * See the single-user spec for the rationale behind the deterministic-invalid
 * justification phrasing.
 *
 * Automation Story: IXHS-6708
 *
 * Test Cases Covered:
 *  - IXHS-4888: AI approves bulk token request for valid business justification
 *  - IXHS-5140: AI rejects bulk token request for invalid business justification
 */

import { test } from "../../../fixtures/admin-center.fixture";

const BULK_VALID_JUSTIFICATION =
  "Onboarding new team members for the Q4 customer support AI project — each needs tokens for training on internal assistants over the next sprint.";
const BULK_INVALID_JUSTIFICATION = "asdfghjk lol just give everyone more tokens nonsense";

test.describe(
  "AdminCenter — Teams — Bulk Token Request AI Review",
  { tag: ["@adminCenterRegression", "@feature=adminCenter-token-request-ai"] },
  () => {
    test.describe.configure({ mode: "serial" });
    test.setTimeout(300000);

    const teamName = process.env.QA_TEST_TEAM_NAME ?? "IXHE-QA-Test1";
    const MIN_USERS_FOR_BULK = 2;

    test.beforeEach(async ({ adminCenterLoginPage, teamAssistantsPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await teamAssistantsPage.clickOnTeamFromList(teamName);
    });

    test(
      "IXHS-4888: Verify AI approves bulk token request for valid business justification",
      { tag: ["@IXHS-6708"] },
      async ({ adminCenterTeamPage, adminCenterLeftPanel, tokenRequestsPage, assert }) => {
        // ARRANGE — need ≥ 2 members with 0 tokens available.
        const userNames = await adminCenterTeamPage.getFirstZeroTokenMemberNames(MIN_USERS_FOR_BULK);
        test.skip(
          userNames.length < MIN_USERS_FOR_BULK,
          `Need at least ${MIN_USERS_FOR_BULK} members with 0 tokens for bulk AI-approve scenario (found ${userNames.length})`
        );
        console.log(`IXHS-4888: bulk-requesting tokens for: ${userNames.join(", ")}`);

        // ACT — select checkboxes, open bulk modal, fill valid justification, confirm.
        await adminCenterTeamPage.selectTeamMemberCheckboxes(userNames);
        await adminCenterTeamPage.bulkRequestTokensForSelected(BULK_VALID_JUSTIFICATION);

        // ASSERT — after AI auto-approves each request, the + icons for these users
        // disappear from the Teams page. Poll the Pending Token Requests page until
        // every user's row shows an AI result (approved rows get promoted off the
        // pending list; that's the definitive "review finished" signal).
        await adminCenterLeftPanel.clickOnTokenRequestMenu();
        for (const name of userNames) {
          await tokenRequestsPage.waitForAIReviewResult(name, "APPROVED:", 90000);
        }
        await adminCenterLeftPanel.clickOnteamMenu();
        await adminCenterTeamPage.refreshTeamMembers(teamName);

        let failures = 0;
        for (const name of userNames) {
          const stillHasPlus = await adminCenterTeamPage.hasPlusIconForUser(name);
          if (stillHasPlus) {
            failures += 1;
            console.log(`⚠️ IXHS-4888: "${name}" still has + icon — AI did not auto-approve`);
          }
        }
        await assert.assertEquals(failures, 0, `All ${userNames.length} users should have been auto-approved`);

        console.log(`✅ IXHS-4888: bulk AI auto-approved ${userNames.length} users with valid justification`);
      }
    );

    test(
      "IXHS-5140: Verify AI rejects bulk token request for invalid business justification",
      { tag: ["@IXHS-6708"] },
      async ({ adminCenterTeamPage, adminCenterLeftPanel, tokenRequestsPage, assert }) => {
        // ARRANGE — need ≥ 2 members with 0 tokens available.
        const userNames = await adminCenterTeamPage.getFirstZeroTokenMemberNames(MIN_USERS_FOR_BULK);
        test.skip(
          userNames.length < MIN_USERS_FOR_BULK,
          `Need at least ${MIN_USERS_FOR_BULK} members with 0 tokens for bulk AI-reject scenario (found ${userNames.length})`
        );
        console.log(`IXHS-5140: bulk-requesting tokens for: ${userNames.join(", ")}`);

        // ACT — select checkboxes, open bulk modal, fill invalid justification, confirm.
        await adminCenterTeamPage.selectTeamMemberCheckboxes(userNames);
        await adminCenterTeamPage.bulkRequestTokensForSelected(BULK_INVALID_JUSTIFICATION);

        // ASSERT — every selected user's request appears on the Pending page
        // with a "REJECTED:" AIReviewResult within the AI-review timeout.
        await adminCenterLeftPanel.clickOnTokenRequestMenu();

        let rejectedCount = 0;
        for (const name of userNames) {
          const rejected = await tokenRequestsPage.waitForAIReviewResult(name, "REJECTED:", 90000);
          if (rejected) {
            rejectedCount += 1;
            console.log(`IXHS-5140: AI rejected "${name}" — ${await tokenRequestsPage.getAIReviewResultForUser(name)}`);
          } else {
            console.log(`⚠️ IXHS-5140: "${name}" did not land with REJECTED: prefix within the timeout`);
          }
        }
        await assert.assertEquals(
          rejectedCount,
          userNames.length,
          `All ${userNames.length} bulk requests should be AI-rejected`
        );

        // Admin rejects each AI-flagged request to keep state clean for subsequent runs.
        for (const name of userNames) {
          const adminRejected = await tokenRequestsPage.acceptOrRejectRequest(name, "Reject");
          await assert.assertTrue(adminRejected, `Admin Reject action should succeed for "${name}"`);
        }

        console.log(`✅ IXHS-5140: bulk AI rejected ${userNames.length} users with invalid justification`);
      }
    );
  }
);
