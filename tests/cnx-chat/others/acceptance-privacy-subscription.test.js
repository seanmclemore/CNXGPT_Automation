import { test } from "../../../fixtures/base.fixture";
import { extractTextFromPdfUsingOCR } from "../../../utils/ocr";

test.describe("login links Tests", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
  });

  test(
    "Verify policy document is up to date using OCR @cnxchatRegression",
    { tag: ["@productionSmoke"] },
    async ({ page, loginPage, assert }) => {
      const [newTab] = await Promise.all([page.context().waitForEvent("page"), loginPage.clickOnAcceptancePolicy()]);

      await newTab.waitForLoadState("load");

      const extractedText = await extractTextFromPdfUsingOCR(newTab);
      console.log("Extracted Text:", extractedText); // Optional debug log

      await assert.assertTextToContain(extractedText, "Privacy Policy");
    }
  );

  test.afterEach(async ({ page }) => {
    await page.close();
  });
});
