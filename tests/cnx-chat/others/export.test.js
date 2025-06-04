import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { PageFactory } from "../../../components/pageFactory";
const fs = require("fs");

test.describe("Export Tests", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  let loginPage;
  let header;
  let prompt;
  let assert;
  let chatWindow;
  let factory;
  let page;
  let randomNum;
  const fileTypes = ["text (.txt)", "json (.json)", "csv (.csv)", "markdown (.md)"];
  test.beforeEach(async ({ page: p }) => {
    page = p;
    factory = new PageFactory(page);
    loginPage = factory.createComponent("login");
    chatWindow = factory.createComponent("chatWindow");
    prompt = factory.createComponent("prompt");
    header = factory.createComponent("header");
    assert = new Assertions(page);
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
    //await page.getByTestId("new-conversation-button").click();
    await page
      .locator("div")
      .filter({ hasText: /^HelloSay hello to accelerated productivity CategoryGeneral$/ })
      .first()
      .click();
    await prompt.enterTextInTextarea("Hello!");
    await chatWindow.getAnyContentFromChatResponse("");
    randomNum = Math.floor(Math.random() * 1000);
  });

  fileTypes.forEach((fileTypeName) => {
    test(`Export conversation to the ${fileTypeName} file`, async () => {
      console.log("Running test for exporting chat conversation to different file types");
      await header.exportShareBtn.click();
      await header.exportBtn.click();
      await page.locator('[data-testid="dropdown-menu"]').click();
      await page.getByRole("option", { name: fileTypeName }).click();
      await page.locator("input#filename").fill("New chat" + randomNum);

      const downloadPromise = page.waitForEvent("download");
      await page.getByRole("button", { name: "Export" }).click();
      const download = await downloadPromise;
      const fileName = download.suggestedFilename();

      await download.saveAs("test-results/" + fileName);
      assert.assertIsTruthy(fs.existsSync("test-results/" + fileName));
    });
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });
});
