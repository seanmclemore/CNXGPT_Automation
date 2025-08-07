/**
 * @module Teams
 * @module TokenRequest
 *
 * This module includes test cases of requesting for tokens , reject the token request for one or more team members.
 * Covers two way of requesting tokens,capture the count of tokens requested for single and multiple team members
 * The test suite includes:
 *
 ***Test Cases Covered**:
 * HGPT -107 Reject token request for single team member using Request Token for Selected Button
 * HGPT -860 Reject token request for single team member using Request Token Icon
 * HGPT -859 Validate token request for user with max tokens using Request Token for Selected Button
 * HGPT -856 Select multiple team members using Request Token for Selected Button and reject the token request
 * @author Lalitha
 * @deprecated the mayority of the scenarios are not good candidate for automation, no data available to test it, and too many steps.
 */

import { test } from "../../../fixtures/admin-center.fixture";

test.describe.skip(
  "Generate a token balance request and reject the token request",
  { tag: ["@feature=adminCenter-token-request", "@adminCenterRegression"] },
  async () => {
    const teamName = "IXHE-QA-Test1";
    const requestName = "admincenter_qatestuser";
    const userOneEmail = "test@abc.com";
    const userTwoEmail = "test1@abc.com";
    const columnNames = ["Email", "Role", "TokenBalance", "IsTokenRequestPending"];
    const userNameWithTokens = "lalitha";
    const multipleUserName = "admincenter";
    const userNames = ["admincenter_qatestuser1", "admincenter_qatestuser"];
    //const userName = "QAtestuser_TokenRequest";
    const numRows = 2;
    const numRow = 1;

    test.beforeEach(
      async ({
        adminCenterLoginPage,
        adminCenterTeamPage,
        tokenRequestsPage,
        assert,
        adminCenterLeftPanel,
        teamAssistantsPage,
      }) => {
        await adminCenterLoginPage.navigateToAdminLogin();
        await teamAssistantsPage.clickOnTeamFromList(teamName);
        //await adminCenterTeamPage.selectClearCheck();
        // await adminCenterTeamPage.showOrHide(true, columnNames);
        await tokenRequestsPage.searchRequest("user23@example.com");
        //await adminCenterTeamPage.tokenPendingStatus(numRow);
        const initialTokenStatus = await adminCenterTeamPage.setUserTokenPendingStatus(numRow);
        const element = initialTokenStatus[0];
        const actualStatus = String(element).toLowerCase() === "true";
        console.log("Actual status:", actualStatus);
        await assert.assertTrue(actualStatus);
        await adminCenterLeftPanel.clickOnTokenRequestMenu();
        await tokenRequestsPage.addUsersInTokenRequests(userNames);
        await adminCenterLeftPanel.clickOnteamMenu();
        await teamAssistantsPage.clickOnTeamFromList(teamName);
      }
    );

    test.afterEach(async ({ adminTab }) => {
      await adminTab.close();
    });

    test("HGPT - 107 Reject token request for single team member using Request Token for Selected Button", async ({
      adminCenterTeamPage,
      tokenRequestsPage,
      assert,
      adminCenterLeftPanel,
      teamAssistantsPage,
      adminTab,
    }) => {
      await adminCenterTeamPage.selectClearCheck();
      await adminCenterTeamPage.showOrHide(true, columnNames);
      await tokenRequestsPage.searchRequest(requestName);
      const confirmmessage = await adminCenterTeamPage.tokenRequestBtnMember(1);
      await assert.assertEquals("1 Member(s) Requested. 1 valid Member(s) processed.", confirmmessage);

      await tokenRequestsPage.searchRequest(requestName);
      const tokenStatus = await adminCenterTeamPage.tokenPendingStatus(1);
      const tokenStatusString = tokenStatus.toString();
      await assert.assertEquals("True", tokenStatusString);

      await adminCenterLeftPanel.clickOnTokenRequestMenu();
      const previousTokenRequestCount = await tokenRequestsPage.tokenRequestCount();
      console.log("previousTokenRequestCount " + previousTokenRequestCount);

      await tokenRequestsPage.searchRequest(requestName);
      await tokenRequestsPage.rejectTokenRequest(1);
      const rejectedText = await adminTab.getByText("Rejected was completed for").textContent();
      console.log(rejectedText);
      const trimmedText = rejectedText.trim();
      const actualText = trimmedText.replace(/\s+/g, " ");
      await assert.assertEquals(`Rejected was completed for 1 Emails: ${userOneEmail}`, actualText);

      await adminCenterLeftPanel.clickOnTokenRequestMenu();
      await adminTab.reload();

      const nextTokenRequestCount = await tokenRequestsPage.tokenRequestCount(1);
      console.log(nextTokenRequestCount);
      const tokenRequestCountDecreased = nextTokenRequestCount < previousTokenRequestCount;
      assert.assertTrue(tokenRequestCountDecreased);

      await adminCenterLeftPanel.clickOnteamMenu();
      await teamAssistantsPage.clickOnTeamFromList(teamName);
      await tokenRequestsPage.searchRequest(requestName);
      const newTokenStatus = await adminCenterTeamPage.tokenPendingStatus(1);
      const newTokenStatusString = newTokenStatus.toString();
      await assert.assertEquals("False", newTokenStatusString);
    });

    test("HGPT -860 Reject token request for single team member using Request Token Icon", async ({
      adminCenterTeamPage,
      tokenRequestsPage,
      adminCenterLeftPanel,
      assert,
      teamAssistantsPage,
      adminTab,
    }) => {
      await adminCenterTeamPage.selectClearCheck();
      await adminCenterTeamPage.showOrHide(true, columnNames);
      await tokenRequestsPage.searchRequest(requestName);
      const confirmmessage = await adminCenterTeamPage.tokenRequestIconSingleMember();
      await assert.assertEquals(`Token Requested for ${requestName}`, confirmmessage);

      await tokenRequestsPage.searchRequest(requestName);
      const tokenStatus = await adminCenterTeamPage.tokenPendingStatus(1);
      const tokenStatusString = tokenStatus.toString();
      await assert.assertEquals("True", tokenStatusString);

      await adminCenterLeftPanel.clickOnTokenRequestMenu();
      const previousTokenRequestCount = await tokenRequestsPage.tokenRequestCount();
      console.log("previousTokenRequestCount " + previousTokenRequestCount);

      await tokenRequestsPage.searchRequest(requestName);
      await tokenRequestsPage.rejectTokenRequest(1);
      const rejectedText = await adminTab.getByText("Rejected was completed for").textContent();
      console.log(rejectedText);
      const trimmedText = rejectedText.trim();
      const actualText = trimmedText.replace(/\s+/g, " ");
      await assert.assertEquals(`Rejected was completed for 1 Emails: ${userOneEmail}`, actualText);

      await adminCenterLeftPanel.clickOnTokenRequestMenu();
      await adminTab.reload();

      const nextTokenRequestCount = await tokenRequestsPage.tokenRequestCount();
      console.log(nextTokenRequestCount);
      const tokenRequestCountDecreased = nextTokenRequestCount < previousTokenRequestCount;
      assert.assertTrue(tokenRequestCountDecreased);

      await adminCenterLeftPanel.clickOnteamMenu();
      await teamAssistantsPage.clickOnTeamFromList(teamName);
      await tokenRequestsPage.searchRequest(requestName);
      const newTokenStatus = await adminCenterTeamPage.tokenPendingStatus(1);
      const newTokenStatusString = newTokenStatus.toString();
      await assert.assertEquals("False", newTokenStatusString);
    });

    test("HGPT - 859 Validate token request for user with max tokens using Request Token for Selected Button", async ({
      adminCenterTeamPage,
      tokenRequestsPage,
      assert,
    }) => {
      await adminCenterTeamPage.selectClearCheck();
      await adminCenterTeamPage.showOrHide(true, columnNames);
      await tokenRequestsPage.searchRequest(userNameWithTokens);
      const confirmmessage = await adminCenterTeamPage.tokenRequestBtnMember(1);
      await assert.assertEquals("1 Member(s) Requested. 0 valid Member(s) processed.", confirmmessage);
    });

    test("HGPT - 856 Select multiple team members using Request Token for Selected Button and reject the token request", async ({
      adminCenterTeamPage,
      adminCenterLeftPanel,
      tokenRequestsPage,
      teamAssistantsPage,
      assert,
      adminTab,
    }) => {
      await adminCenterTeamPage.selectClearCheck();
      await adminCenterTeamPage.showOrHide(true, columnNames);
      await tokenRequestsPage.searchRequest(multipleUserName);
      const confirmmessage = await adminCenterTeamPage.tokenRequestBtnMember(numRows);
      await assert.assertEquals("2 Member(s) Requested. 2 valid Member(s) processed.", confirmmessage);

      await tokenRequestsPage.searchRequest(multipleUserName);
      const fetchCellStatus = await adminCenterTeamPage.tokenPendingStatus(numRows);
      console.log(fetchCellStatus);
      const expectedStatus = ["True", "True"];
      await assert.assertArrayContainsAllElements(expectedStatus, fetchCellStatus);
      console.log("Status shows true for multiple team members passed");

      await adminCenterLeftPanel.clickOnTokenRequestMenu();
      const previousTokenRequestCount = await tokenRequestsPage.tokenRequestCount();
      console.log("previousTokenRequestCount " + previousTokenRequestCount);

      await tokenRequestsPage.searchRequest(multipleUserName);
      await tokenRequestsPage.rejectTokenRequest(2);
      const rejectedText = await adminTab.getByText("Rejected was completed for").textContent();
      console.log(rejectedText);
      const trimmedText = rejectedText.trim();
      const actualText = trimmedText.replace(/\s+/g, " ");
      await assert.assertEquals(`Rejected was completed for 2 Emails: ${userOneEmail} ${userTwoEmail}`, actualText);

      await adminCenterLeftPanel.clickOnTokenRequestMenu();
      await adminTab.reload();

      const nextTokenRequestCount = await tokenRequestsPage.tokenRequestCount();
      console.log(nextTokenRequestCount);
      const tokenRequestCountDecreased = nextTokenRequestCount < previousTokenRequestCount;
      assert.assertTrue(tokenRequestCountDecreased);

      await adminCenterLeftPanel.clickOnteamMenu();
      await teamAssistantsPage.clickOnTeamFromList(teamName);
      await tokenRequestsPage.searchRequest(requestName);
      const newTokenStatus = await adminCenterTeamPage.tokenPendingStatus(1);
      const finalStatus = ["False", "False"];
      await assert.assertArrayContainsAllElements(finalStatus, newTokenStatus);
    });
  }
);
