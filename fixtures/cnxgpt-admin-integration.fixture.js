import { test as base } from "@playwright/test";

// Admin Center POMs
import { AdminCenterLoginPage } from "../pages/admin-center/admin-center-login-page";
import { ManageAssistantsPage } from "../pages/admin-center/manage-assistants-page";
import { AdminCenterLeftPanel } from "../components/admin-center/admin-center-left-panel";

// CNX GPT POMs
import { CnxLoginPage } from "../pages/cnx-chat/login-page";
import { ChatWindow } from "../components/chat-window";
import { Header } from "../components/header";
import { AssistantLibrary } from "../components/assistant-library";
import { RightSideMenu } from "../components/right-side-menu";
import { TeamAssistantsPage } from "../pages/admin-center/team-assistants-page";
import { Assertions } from "../utils/assertions";

export const test = base.extend({
  adminURL: [process.env.ADMIN_URL, { option: true }],
  // Admin Center fixtures
  adminCenterLoginPage: async ({ page, adminURL }, use) => {
    const adminLoginPage = new AdminCenterLoginPage(page, adminURL);
    await use(adminLoginPage);
  },
  adminCenterLeftMenu: async ({ page }, use) => {
    const leftPanel = new AdminCenterLeftPanel(page);
    await use(leftPanel);
  },
  manageAssistantPage: async ({ page }, use) => {
    const manageAssistant = new ManageAssistantsPage(page);
    await use(manageAssistant);
  },
  teamAssistantsPage: async ({ page }, use) => {
    const teamAssistantsPage = new TeamAssistantsPage(page);
    await use(teamAssistantsPage);
  },
  // CNX GPT fixtures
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
  rightMenu: async ({ page }, use) => {
    const rightMenu = new RightSideMenu(page);
    await use(rightMenu);
  },
  //common functions
  assert: async ({ page }, use) => {
    const assert = new Assertions(page);
    await use(assert);
  },
});
