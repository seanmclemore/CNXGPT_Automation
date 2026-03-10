import { test } from "../../../fixtures/base.fixture";
import fs from "fs";

const fileTypes = ["text (.txt)", "json (.json)", "csv (.csv)", "markdown (.md)"];

test.describe("Export Tests", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  let randomNum;

  test.beforeEach(async ({ loginPage, prompt, chatWindow, page }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();

    await page
      .locator("div")
      .filter({ hasText: /^HelloSay hello to accelerated productivity CategoryGeneral$/ })
      .first()
      .click();

    await prompt.enterTextInTextarea("Hello!");
    await chatWindow.getAnyContentFromChatResponse("");

    randomNum = Math.floor(Math.random() * 1000000);
  });

  fileTypes.forEach((fileTypeName) => {
    test(`Export conversation to the ${fileTypeName} file`, async ({ header, page, assert }) => {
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

      await assert.assertIsTruthy(fs.existsSync("test-results/" + fileName));
    });
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });
});
