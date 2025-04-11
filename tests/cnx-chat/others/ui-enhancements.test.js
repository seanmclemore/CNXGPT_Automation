import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { PageFactory } from "../../../components/pageFactory";
import { readFileSync } from "fs";
import { join } from "path";
const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe("cnxchat UI enhancements", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  let loginPage;
  let header;
  let prompt;
  let assert;
  let factory;
  let page;
  let leftSideMenu;
  let assistantLibrary;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    factory = new PageFactory(page);
    loginPage = factory.createComponent("login");
    prompt = factory.createComponent("prompt");
    header = factory.createComponent("header");
    leftSideMenu = factory.createComponent("leftMenu");
    assistantLibrary = factory.createComponent("assistantLibrary");
    assert = new Assertions(page);
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  assistants.forEach((assistant) => {
    test("Verify assistant is selected after refreshing page", async () => {
      console.log(`Running test: ${test.info().title}`);
      await assistantLibrary.selectAssistantFromLibrary(assistant);
      await page.reload();
      await page.waitForLoadState("load");
      const isAssistantTitleVisible = await prompt.findAssistantNameWithText(assistant);
      await assert.assertTrue(isAssistantTitleVisible, "Assistant title is not visible");
    });
  });

  test("Validate header elements", async () => {
    console.log(`Running test: ${test.info().title}`);
    await leftSideMenu.openLeftSideNav();
    const isStarIconVisible = await header.verifyStarIconIsVisible();
    await assert.assertTrue(isStarIconVisible, "star icon is not visible");
  });

  test.afterEach(async () => {
    await page.close();
  });
});
