/**
 * @module Teams
 * @module TokenRequest
 *
 * This module includes test cases of rejecting tokens.
 * The test suite includes:
 *
 ***Test Cases Covered**:
 * HGPT -107 Reject token request for single team member using Request Token for Selected Button
 * HGPT -860 Reject token request for single team member using Request Token Icon
 * @author Sean mclemore
 */

import { test } from "../../../fixtures/admin-center.fixture";
let userNameForTokenRequest;

test.describe(
  "Reject token request",
  { tag: ["@feature=adminCenter-token-request", "@adminCenterRegression"] },
  async () => {
    const teamName = "IXHE-QA-Test1";

    test.beforeEach(async ({ adminCenterLoginPage, adminCenterTeamPage, teamAssistantsPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await teamAssistantsPage.clickOnTeamFromList(teamName);
      const available = await adminCenterTeamPage.isRequestMoreTokensAvailable();
      test.skip(!available, "Skipping because no data available for request tokens");
      userNameForTokenRequest = await adminCenterTeamPage.requestMoreTokens();
      console.log("Token was requested for:", userNameForTokenRequest);
    });

    test.afterEach(async ({ adminTab }) => {
      await adminTab.close();
    });

    test("HGPT - 860 Reject token request for single team member using Request Token for Selected Button", async ({
      tokenRequestsPage,
      assert,
      adminCenterLeftPanel,
    }) => {
      await adminCenterLeftPanel.clickOnTokenRequestMenu();
      await tokenRequestsPage.searchRequest(userNameForTokenRequest);
      const rejectConfirmation = await tokenRequestsPage.acceptOrRejectRequest(userNameForTokenRequest, "Reject");
      await assert.assertTrue(rejectConfirmation);
    });

    test("HGPT 855 Accept token request for single team member using Request Token for Selected Button", async ({
      tokenRequestsPage,
      assert,
      adminCenterLeftPanel,
    }) => {
      await adminCenterLeftPanel.clickOnTokenRequestMenu();
      await tokenRequestsPage.searchRequest(userNameForTokenRequest);
      const rejectConfirmation = await tokenRequestsPage.acceptOrRejectRequest(userNameForTokenRequest, "Approve");
      await assert.assertTrue(rejectConfirmation);
    });
  }
);
