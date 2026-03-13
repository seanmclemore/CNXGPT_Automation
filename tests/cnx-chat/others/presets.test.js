import { test } from "../../../fixtures/base.fixture";

test.describe("Preset Tests", { tag: ["@feature=other-tests", "@cnxchatRegression", "@presets"] }, () => {
  test.beforeEach(async ({ loginPage, chatWindow, prompt }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton("");
    await prompt.enterTextInTextarea("Hello!");
    await chatWindow.getAnyContentFromChatResponse("");
  });

  test(
    "IXHS-350 IXHS-351 IXHS-353: Create new preset",
    { tag: ["@cnxchatSmoke", "@productionSmoke"] },
    async ({ header, assert }) => {
      console.log("Running test for creating new presets...");
      const isSpanVisible = await header.savePreset("presetName");
      await assert.assertTrue(isSpanVisible, "Preset was not created");
    }
  );

  test("Edit preset @testCoverage", async ({ header }) => {
    console.log("Running test for editing presets");

    await header.savePreset("presetName");
    await header.editPreset("presetName", "editName");
  });

  test("Select default preset @testCoverage", async ({ header }) => {
    console.log("Running test for editing presets");

    await header.savePreset("presetName");
    await header.selectDefaultPreset("presetName");
  });

  test.afterEach(async ({ page, header }) => {
    await header.deletePreset();
    await page.close();
  });
});
