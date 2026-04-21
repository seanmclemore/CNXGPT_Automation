import { test as base } from "@playwright/test";
import { Assertions } from "../utils/assertions";
import { AssertionsHelper } from "../utils/assertions-helper";

// POM Classes
import { CnxLoginPage } from "../pages/cnx-chat/login-page";
import { ChatWindow } from "../components/chat-window";
import { RightSideMenu } from "../components/right-side-menu";
import { Header } from "../components/header";
import { AssistantLibrary } from "../components/assistant-library";
import { Prompt } from "../components/prompt";
import { LeftSideMenu } from "../components/left-side-menu";
import { LanguageTestHelper } from "../utils/language-test-helper";
import { ChatHistory } from "../components/chat-history";
import { HelpDialog } from "../components/help-dialog";
import { PageNotFound } from "../components/page-not-found";
import { UnifiedNavWidget } from "../components/unified-nav-widget";
import { ErrorPage } from "../components/error-page";
import { MemorySettings } from "../components/memory-settings";
import { MemoryClient } from "../api-clients/cnxgpt/memory.client";

// Extend the test with custom fixtures
export const test = base.extend({
  adminURL: [process.env.ADMIN_URL, { option: true }],
  baseURL: [process.env.CNXCHAT_URL, { option: true }],
  voiceworxURL: ["", { option: true }],
  page: async ({ page }, use, testInfo) => {
    // BEFORE TEST
    console.log(
      `\n▶️ START TEST: ${testInfo.title}\n` + `   File: ${testInfo.file}\n` + `   Project: ${testInfo.project.name}\n`
    );

    const startTime = Date.now();

    await use(page);
    //AFTER TEST
    const duration = Date.now() - startTime;
    const status = testInfo.status.toUpperCase();

    if (testInfo.status === "passed") {
      console.log(`✅ TEST PASSED: ${testInfo.title}`);
    } else if (testInfo.status === "failed") {
      console.log(`❌ TEST FAILED: ${testInfo.title}`);
    } else if (testInfo.status === "skipped") {
      console.log(`⏭ TEST SKIPPED: ${testInfo.title}`);
    }
    console.log(`\n END TEST: ${testInfo.title}\n` + `   Status: ${status}\n` + `   Duration: ${duration} ms\n`);
  },

  assert: async ({ page }, use) => {
    const assert = new Assertions(page);
    await use(assert);
  },
  assertionHelper: async ({ page }, use) => {
    const assertionHelper = new AssertionsHelper(page);
    await use(assertionHelper);
  },

  loginPage: async ({ page, baseURL }, use) => {
    const loginPage = new CnxLoginPage(page, baseURL);
    await use(loginPage);
  },

  chatWindow: async ({ page }, use) => {
    const chatWindow = new ChatWindow(page);
    await use(chatWindow);
  },
  rightMenu: async ({ page }, use) => {
    const rightMenu = new RightSideMenu(page);
    await use(rightMenu);
  },
  header: async ({ page }, use) => {
    const header = new Header(page);
    await use(header);
  },
  assistantLibrary: async ({ page }, use) => {
    const assistantLibrary = new AssistantLibrary(page);
    await use(assistantLibrary);
  },
  prompt: async ({ page }, use) => {
    const prompt = new Prompt(page);
    await use(prompt);
  },
  leftSideMenu: async ({ page }, use) => {
    const leftSideMenu = new LeftSideMenu(page);
    await use(leftSideMenu);
  },
  langHelper: async ({ page }, use) => {
    const langHelper = new LanguageTestHelper(page);
    await use(langHelper);
  },
  chatHistory: async ({ page }, use) => {
    const chatHistory = new ChatHistory(page);
    await use(chatHistory);
  },
  helpDialog: async ({ page }, use) => {
    const helpDialog = new HelpDialog(page);
    await use(helpDialog);
  },
  pageNotFound: async ({ page, baseURL }, use) => {
    const pageNotFound = new PageNotFound(page, baseURL);
    await use(pageNotFound);
  },
  unifiedNav: async ({ page }, use) => {
    const unifiedNav = new UnifiedNavWidget(page);
    await use(unifiedNav);
  },
  errorPage: async ({ page, baseURL }, use) => {
    const errorPage = new ErrorPage(page, baseURL);
    await use(errorPage);
  },
  memorySettings: async ({ page }, use) => {
    const memorySettings = new MemorySettings(page);
    await use(memorySettings);
  },
  /**
   * Memory API client bound to the authenticated browser's request context.
   * Intended for seeding / cleaning up memory facts in UI tests — UI-only
   * cleanup is too slow and brittle for an afterEach.
   */
  memoryClient: async ({ page }, use) => {
    const client = new MemoryClient(page.request);
    await use(client);
  },
});
