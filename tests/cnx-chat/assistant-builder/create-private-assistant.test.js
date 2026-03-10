import { test } from "../../../fixtures/base.fixture";
const randomNum = Math.floor(Math.random() * 1000000);
const assistantName = "automation" + randomNum;

test.describe("Create new assistant", { tag: ["@feature=private-assistants", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage, header, assistantLibrary }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
    await header.createAssistantBtn.waitFor({ state: "visible" });
    await header.createAssistantBtn.click();
    await assistantLibrary.expandAssistantBuilderIfCollapsed();
  });

  test.afterEach(async ({ page, assistantLibrary }) => {
    await assistantLibrary.deleteAssistant(assistantName);
    await page.close();
  });

  test("Create a new private assistant", { tag: ["@productionSmoke"] }, async ({ assert, rightMenu }) => {
    const isDisplayed = await rightMenu.createNewAssistant(assistantName, "test", "test", "CX", "Private", "", {
      piiRedactionEnabled: false,
      piiRedactionOffReason: "Automation: validating behavior with redaction disabled",
    });
    await assert.assertTrue(isDisplayed, "Confirmation message was not displayed after creating assistant");
  });
});
