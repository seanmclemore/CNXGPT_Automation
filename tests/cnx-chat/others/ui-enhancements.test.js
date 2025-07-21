import { test } from "../../../fixtures/base.fixture";
import { readFileSync } from "fs";
import { join } from "path";
const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe("cnxchat UI enhancements", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  assistants.forEach((assistant) => {
    test("Verify assistant is selected after refreshing page", async ({ assistantLibrary, page, assert }) => {
      console.log(`Running test: ${test.info().title}`);
      await assistantLibrary.selectAssistantFromLibrary(assistant);
      await page.reload();
      await page.waitForLoadState("load");
      const isAssistantTitleVisible = await prompt.findAssistantNameWithText(assistant);
      await assert.assertTrue(isAssistantTitleVisible, "Assistant title is not visible");
    });
  });

  test("Validate header elements", async ({ leftSideMenu, assert, header }) => {
    console.log(`Running test: ${test.info().title}`);
    await leftSideMenu.openLeftSideNav();
    const isStarIconVisible = await header.verifyStarIconIsVisible();
    await assert.assertTrue(isStarIconVisible, "star icon is not visible");
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });
});
