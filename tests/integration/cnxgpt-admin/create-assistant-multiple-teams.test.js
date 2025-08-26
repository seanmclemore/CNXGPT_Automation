import { test } from "../../../fixtures/cnxgpt-admin-integration.fixture";

const assistantName = "automation-" + Date.now();

test.describe("Create new assistant and assign to teams", () => {
  test.beforeEach(async ({ loginPage, header, assistantLibrary }) => {
    console.log("Login to cnxgpt app");
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
    await header.createAssistantBtn.waitFor({ state: "visible" });
    await header.createAssistantBtn.click();
    await assistantLibrary.expandAssistantBuilderIfCollapsed();
  });

  const testCases = [
    { description: "One Team", teams: ["IXHE-QA-Test1"] },
    { description: "Two Teams", teams: ["IXHE-QA-Test1", "IXHE-QA-Test2"] },
  ];

  testCases.forEach(({ description, teams }) => {
    test(
      `Assign assistant to ${description}`,
      { tag: ["@feature=integration"] },
      async ({ rightMenu, adminCenterLoginPage, adminCenterLeftMenu, teamAssistantsPage, assert }) => {
        console.log(`Create a new assistant assigned to: ${teams}`);
        await rightMenu.createNewAssistant(assistantName, "test", "test", "CX", "Share only with Team", teams);
        console.log("Navigate to Admin Center and approve assistant");
        await adminCenterLoginPage.goToAdminCenter();
        await adminCenterLeftMenu.navigateToMenuByTestId("team-assistants-nav-link");

        for (const team of teams) {
          await teamAssistantsPage.clickOnTeamFromList(team);
          const isDisplayed = await teamAssistantsPage.approveOrRejectAssistants(assistantName, "Approve", true);
          await assert.assertTrue(isDisplayed, "Unable to approve assistant request:" + assistantName);
        }
      }
    );
  });

  test.afterEach(async ({ manageAssistantPage }) => {
    await manageAssistantPage.deleteAssistant(assistantName);
  });
});
