/**
 * CNX GPT + VNext Integration test fixture.
 * Combines CNX GPT UI POMs with VNext API client for cross-system integration tests.
 * Extends vnext.fixture.js so that VNext API auth logic (browserForApi, apiContext,
 * vnextChatClient, vnextModels, vnextAssistantId) lives in one place.
 */
import { test as vnextBase } from "./vnext.fixture.js";

// CNX GPT POMs
import { CnxLoginPage } from "../pages/cnx-chat/login-page";
import { ChatWindow } from "../components/chat-window";
import { Header } from "../components/header";
import { AssistantLibrary } from "../components/assistant-library";
import { RightSideMenu } from "../components/right-side-menu";
import { Prompt } from "../components/prompt";
import { LeftSideMenu } from "../components/left-side-menu";
import { Assertions } from "../utils/assertions";

export const test = vnextBase.extend({
  // --- CNX GPT UI fixtures ---
  loginPage: async ({ page, baseURL }, use) => {
    const login = new CnxLoginPage(page, baseURL);
    await use(login);
  },
  chatWindow: async ({ page }, use) => {
    const chat = new ChatWindow(page);
    await use(chat);
  },
  header: async ({ page }, use) => {
    const hdr = new Header(page);
    await use(hdr);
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
  rightMenu: async ({ page }, use) => {
    const rightMenu = new RightSideMenu(page);
    await use(rightMenu);
  },
  assert: async ({ page }, use) => {
    const assert = new Assertions(page);
    await use(assert);
  },
});

export { expect } from "@playwright/test";
