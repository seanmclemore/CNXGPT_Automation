import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { PageFactory } from "../../../components/pageFactory";

test.describe("Preconfigured assistant Tests", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  let loginPage;
  let assert;
  let chatWindow;
  let factory;

  test.beforeEach(async ({ page }) => {
    factory = new PageFactory(page);
    loginPage = factory.createComponent("login");
    chatWindow = factory.createComponent("chatWindow");
    assert = new Assertions(page);
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test("Select preconfigured assistant  @testCoverage", { tag: ["@cnxchatSmoke", "@productionSmoke"] }, async () => {
    console.log(`Running test: ${test.info().title}`);
    await chatWindow.selectPreconfiguredAssistant("SmartContent");
    const isSmartPlanVisible = await chatWindow.verifyAssistantName("SmartPlan");
    await assert.assertTrue(isSmartPlanVisible, "preconfigured assistant was not selected");
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });
});
