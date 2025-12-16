import { test } from "../../../fixtures/base.fixture";

test.describe("Preconfigured assistant Tests", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test(
    "IXHS-370: Select preconfigured assistant  @testCoverage",
    { tag: ["@cnxchatSmoke", "@productionSmoke"] },
    async ({ chatWindow, assert }) => {
      console.log(`Running test: ${test.info().title}`);
      await chatWindow.selectPreconfiguredAssistant("SmartPlan");
      const isSmartPlanVisible = await chatWindow.verifyAssistantName("SmartPlan");
      await assert.assertTrue(isSmartPlanVisible, "preconfigured assistant was not selected");
    }
  );

  test.afterEach(async ({ page }) => {
    await page.close();
  });
});
