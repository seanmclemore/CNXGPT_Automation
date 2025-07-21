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

import fs from "fs";
import path from "path";
const user2SessionFile = path.resolve("./sessions/user2-session.json");

// Extend the test with custom fixtures
export const test = base.extend({
  adminURL: [process.env.ADMIN_URL, { option: true }],
  baseURL: [process.env.CNXCHAT_URL, { option: true }],
  voiceworxURL: ["", { option: true }],
  page: async ({ page }, use) => {
    await use(page);
    if (!page.isClosed()) {
      await page.close();
    }
  },
  user2: async ({ browser }, use) => {
    let userTwoContext;
    try {
      if (!fs.existsSync(user2SessionFile)) {
        throw new Error(`The storage state file does not exist: ${user2SessionFile}`);
      }
      userTwoContext = await browser.newContext({
        storageState: user2SessionFile,
      });
      const page = await userTwoContext.newPage();

      await use({ context: userTwoContext, page });
      await userTwoContext.close();
    } catch (error) {
      console.error(`Error while creating a new browser context: ${error.message}`);
      if (userTwoContext) {
        await userTwoContext.close();
      }
      throw error;
    }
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
  chatWindow2: async ({ user2 }, use) => {
    const chatWindow = new ChatWindow(user2);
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
});
