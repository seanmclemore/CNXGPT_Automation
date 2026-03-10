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

let cnxchatLoginPage;
let cnxchatChatWindow;
let cnxchatPrompt;
let assert;
let factory;
let cnxchatLeftSideMenu;
let actualContent;
let searchText;
let assistantLibrary;

test.beforeEach(async ({ page }) => {
  factory = new PageFactory(page);
  cnxchatLoginPage = factory.createPage("cnxchatlogin");
  cnxchatChatWindow = factory.createComponent("chatWindow");
  cnxchatPrompt = factory.createComponent("prompt");
  assert = new Assertions(page);
  cnxchatLeftSideMenu = factory.createComponent("leftMenu");
  assistantLibrary = factory.createComponent("assistantLibrary");
});

test("voiceworx-cnxchat: verify conversation history", { tag: ["@feature=integration"] }, async () => {
  await cnxchatLoginPage.navigateToLogin();
  await cnxchatLoginPage.tryClickSignInButton();
  await assistantLibrary.selectAssistantFromLibrary("GPT Service Assistant Test 3.1");
  await cnxchatPrompt.enterTextInTextarea("what is voiceworx?");
  actualContent = await cnxchatChatWindow.getAnyContentFromChatResponse(assistantName);
  searchText = /Hello!|Voiceworx|Voice/i;
  await assert.assertMatchesRegex(actualContent, searchText, "Search text doesn't match for assistant");
  await cnxchatLeftSideMenu.searchConversationHistory("Voiceworx");
});

test.afterEach(async ({ page }) => {
  const currentUrl = page.url();
  console.log(`Current URL after click: ${currentUrl}`);
  await page.goto(currentUrl);
  await page.waitForLoadState("domcontentloaded");
  await assert.assertMatchesRegex(actualContent, searchText, "Search text doesn't match for assistant");
  await page.close();
});
