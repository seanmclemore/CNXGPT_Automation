import { test as base } from "./base.fixture";
import { AdminCenterTeamPage } from "../pages/admin-center/teams-page";
import { TeamAssistantsPage } from "../pages/admin-center/team-assistants-page";
import { ManageAssistantsPage } from "../pages/admin-center/manage-assistants-page";
import { AdminCenterLoginPage } from "../pages/admin-center/admin-center-login-page";
import { TeamConfigurationsPage } from "../pages/admin-center/team-configurations-page";
import { TokenRequestsPage } from "../pages/admin-center/token-requests-page";
import { RedisCachePage } from "../pages/admin-center/redis-cache-page";

import { AdminCenterLeftPanel } from "../components/admin-center/admin-center-left-panel";
import { AddAssistantPage } from "../pages/admin-center/add-assistant-page";

export const test = base.extend({
  adminTab: async ({ context }, use) => {
    const newTab = await context.newPage();
    await use(newTab);
    await newTab.close();
  },

  adminCenterLoginPage: async ({ adminTab, adminURL }, use) => {
    const adminCenterloginPage = new AdminCenterLoginPage(adminTab, adminURL);
    adminCenterloginPage.navigateToAdminLogin();
    await use(adminCenterloginPage);
  },
  adminCenterTeams: async ({ adminTab }, use) => {
    const adminCenterTeams = new AdminCenterTeamPage(adminTab);
    await use(adminCenterTeams);
  },
  teamAssistantsPage: async ({ adminTab }, use) => {
    const teamAssistantsPage = new TeamAssistantsPage(adminTab);
    await use(teamAssistantsPage);
  },
  manageAssistantPage: async ({ adminTab }, use) => {
    const manageAssistantPage = new ManageAssistantsPage(adminTab);
    await use(manageAssistantPage);
  },
  adminCenterLeftPanel: async ({ adminTab }, use) => {
    const adminCenterLeftPanel = new AdminCenterLeftPanel(adminTab);
    await use(adminCenterLeftPanel);
  },
  addAssistantPage: async ({ adminTab }, use) => {
    const addAssistantPage = new AddAssistantPage(adminTab);
    await use(addAssistantPage);
  },
  teamConfigurationsPage: async ({ adminTab }, use) => {
    const teamConfigurationsPage = new TeamConfigurationsPage(adminTab);
    await use(teamConfigurationsPage);
  },
  tokenRequestsPage: async ({ adminTab }, use) => {
    const tokenRequestsPage = new TokenRequestsPage(adminTab);
    await use(tokenRequestsPage);
  },
  redisCachePage: async ({ adminTab }, use) => {
    const redisCachePage = new RedisCachePage(adminTab);
    await use(redisCachePage);
  },
});
