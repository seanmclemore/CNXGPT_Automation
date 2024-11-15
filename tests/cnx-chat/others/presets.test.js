import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { join } from "path";
import { readFileSync } from "fs";
import { PageFactory } from "../../../components/pageFactory";

// Load the assistants from the JSON file
const assistantsFilePath = join(
  __dirname,
  "../../../test-data/assistants.json"
);

const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe("Page Interaction Tests @regression", () => {
  let loginPage;
  let header;
  let page;
  let prompt;
  let assert;
  let chatWindow;
  let factory;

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
    await prompt.enterTextInTextarea("Hello!");
    await chatWindow.getAnyContentFromChatResponse("");
  });

  test("Create new preset", async () => {
    console.log("Running test for creating new presets...");
    const isSpanVisible = await header.savePreset("presetName");
    assert.assertTrue(isSpanVisible, "Preset was not created");
  });

  test("Edit preset", async () => {
    console.log("Running test for editing presets");

    await header.savePreset("presetName");
    //await header.presetListBtn.waitFor({ state: "visible" });
    await header.editPreset("editName");
    //assert.assertTrue(isSpanVisible, "Preset was not created");
  });

  test.afterEach(async () => {
    //await header.deletePreset();
    await page.close();
  });
});
