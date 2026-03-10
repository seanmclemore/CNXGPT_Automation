/**
 * @module VoiceworxAssistant
 *
 * This module includes test cases for voiceworx login page.
 *
 * Covers the following scenarios:
 * HGPT-793 create new voiceworx assistant
 * HGPT-819 search voiceworx assistant
 * HGPT-792 delete voiceworx assistant
 * @author Sean Mclemore
 */
import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { PageFactory } from "../../../components/pageFactory";

const randomNum = Math.floor(Math.random() * 1000000);
const assistantName = "QA-Voiceworx" + randomNum;

test.describe("cnxchat and voiceworx @voiceworXIntegration", () => {
  let voiceworxLoginPage;
  let cnxchatLoginPage;
  let cnxchatChatWindow;
  let cnxchatPrompt;
  let assert;
  let factory;
  let voiceworxBlueprint;
  let assistantPublishList;
  let voiceworxCustomAppsPage;
  let cnxchatRightSideMenu;
  let assistantLibrary;

  test.beforeEach(async ({ page }) => {
    factory = new PageFactory(page);
    cnxchatLoginPage = factory.createPage("cnxchatlogin");
    cnxchatChatWindow = factory.createComponent("chatWindow");
    cnxchatPrompt = factory.createComponent("prompt");
    voiceworxLoginPage = factory.createPage("voiceworxSignInPage");
    voiceworxCustomAppsPage = factory.createPage("voiceworxCustomAppsPage");
    voiceworxBlueprint = factory.createComponent("blueprint");
    assistantPublishList = factory.createComponent("assistantPublishList");
    assert = new Assertions(page);
    await voiceworxLoginPage.signInToVoiceworx();
    await voiceworxBlueprint.createAssistant(assistantName, "any description");
    await voiceworxCustomAppsPage.publishVoiceworxAssistant(assistantName);
    cnxchatRightSideMenu = factory.createComponent("rightMenu");
    assistantLibrary = factory.createComponent("assistantLibrary");
  });

  test("Interact with voiceworx assistant from cnxchat", { tag: ["@feature=integration"] }, async () => {
    await cnxchatLoginPage.navigateToLogin();
    await cnxchatLoginPage.tryClickSignInButton();
    await assistantLibrary.selectAssistantFromLibrary(assistantName);
    await cnxchatPrompt.enterTextInTextarea("Hello!");
    const actualContent = await cnxchatChatWindow.getAnyContentFromChatResponse(assistantName);
    const searchText = /Hello!|Hello|How can I assist you today/i;
    await assert.assertMatchesRegex(actualContent, searchText, "Search text doesn't match for assistant");

    const isCreateAssistantOptionSelected = await cnxchatRightSideMenu.verifyCreateAssistantDefaultOption();
    await assert.assertTrue(isCreateAssistantOptionSelected, "Create assistant option was not selected by default");

    const areDisabled = await cnxchatRightSideMenu.verifyUploadBtnAreDisabled();
    await assert.assertTrue(areDisabled, "Upload buttons are not disabled");
  });

  test.afterEach(async ({ page }) => {
    await voiceworxLoginPage.navigateToVoiceworxUrl();
    await assistantPublishList.deleteVoiceworxAssistant(assistantName);
    await page.close();
  });
});
