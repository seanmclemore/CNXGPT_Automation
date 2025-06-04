import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { PageFactory } from "../../../components/pageFactory";

const randomNum = Math.floor(Math.random() * 1000);
const assistantName = "automation" + randomNum;

test.describe("Create new assistant", { tag: ["@feature=private-assistants", "@cnxchatRegression"] }, () => {
  let loginPage;
  let page;
  let rightMenu;
  let assert;
  let factory;
  let header;
  let assistantLibrary;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    factory = new PageFactory(page);
    loginPage = factory.createComponent("login");
    rightMenu = factory.createComponent("rightMenu");
    header = factory.createComponent("header");
    assistantLibrary = factory.createComponent("assistantLibrary");
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
    await header.createAssistantBtn.waitFor({ state: "visible" });
    await header.createAssistantBtn.click();
    await assistantLibrary.expandAssistantBuilderIfCollapsed();
    assert = new Assertions(page);
  });

  test.afterEach(async () => {
    if (rightMenu) {
      await rightMenu.deleteAssistant(assistantName);
    }
    await page.close();
  });

  test("Create a new private assistant", { tag: ["@cnxchatSmoke", "@productionSmoke"] }, async () => {
    const isDisplayed = await rightMenu.createNewAssistant(assistantName, "test", "test", "CX", "Private");
    await assert.assertTrue(isDisplayed, "Confirmation message was not displayed after creating assistant");
  });
});
