import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { PageFactory } from "../../../components/pageFactory";

test.describe("Preset Tests", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  let loginPage;
  let header;
  let prompt;
  let assert;
  let chatWindow;
  let factory;

  test.beforeEach(async ({ page }) => {
    factory = new PageFactory(page);
    loginPage = factory.createComponent("login");
    chatWindow = factory.createComponent("chatWindow");
    prompt = factory.createComponent("prompt");
    header = factory.createComponent("header");
    assert = new Assertions(page);
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton("");
    await prompt.enterTextInTextarea("Hello!");
    await chatWindow.getAnyContentFromChatResponse("");
  });

  test("Create new preset", { tag: ["@cnxchatSmoke", "@productionSmoke"] }, async () => {
    console.log("Running test for creating new presets...");
    const isSpanVisible = await header.savePreset("presetName");
    await assert.assertTrue(isSpanVisible, "Preset was not created");
  });

  test("Edit preset @testCoverage", async () => {
    console.log("Running test for editing presets");

    await header.savePreset("presetName");
    await header.editPreset("presetName", "editName");
  });

  test("Select default preset @testCoverage", async () => {
    console.log("Running test for editing presets");

    await header.savePreset("presetName");
    await header.selectDefaultPreset("presetName");
  });

  test.afterEach(async ({ page }) => {
    await header.deletePreset();
    await page.close();
  });
});
