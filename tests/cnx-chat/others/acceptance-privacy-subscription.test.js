import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { PageFactory } from "../../../components/pageFactory";
import { extractTextFromPdfUsingOCR } from "../../../utils/ocr";
test.describe("login links Tests", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  let loginPage;
  let assert;
  let factory;

  test.beforeEach(async ({ page }) => {
    factory = new PageFactory(page);
    loginPage = factory.createComponent("login");
    assert = new Assertions(page);
    await loginPage.navigateToLogin();
  });

  test(
    "Verify policy document is up to date using OCR @cnxchatRegression",
    { tag: ["@cnxchatSmoke", "@productionSmoke"] },
    async ({ page }) => {
      const [newTab] = await Promise.all([page.context().waitForEvent("page"), loginPage.clickOnAcceptancePolicy()]);
      await newTab.waitForLoadState("load");
      const extractedText = await extractTextFromPdfUsingOCR(newTab);

      console.log("Extracted Text:", extractedText); // Optional: log OCR output
      await assert.assertTextToContain(extractedText, "October 2, 2024");
    }
  );

  test.afterEach(async ({ page }) => {
    await page.close();
  });
});
