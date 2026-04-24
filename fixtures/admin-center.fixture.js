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
import { AccessControlPage } from "../pages/admin-center/access-control-page";
import { PaginationComponent } from "../components/admin-center/pagination-component";
import { AnalyticsPage } from "../pages/admin-center/analytics-page";
import { FeedbackDashboardPage } from "../pages/admin-center/feedback-dashboard-page";
import { OrganizationsPage } from "../pages/admin-center/organizations-page";
import { UserMetricsPage } from "../pages/admin-center/user-metrics-page";
import { UsersMappingComponent } from "../components/admin-center/teams/user-mapping-component";
import { TeamSelectionComponent } from "../components/admin-center/teams/team-selection.component";
import { AddTeamMemberComponent } from "../components/admin-center/teams/add-team-member.component";
import { TeamMembersPage } from "../pages/admin-center/team-members.page";
import { QuickEditPage } from "../pages/admin-center/quick-edit-page";
import { BulkUploadComponent } from "../components/admin-center/teams/bulk-upload.component";
import { AddAssistantComponent } from "../components/admin-center/manage assistants/add-assistants.component";
import { HeaderComponent } from "../components/admin-center/header.component";

export const test = base.extend({
  adminTab: async ({ page }, use) => {
    await use(page);
  },

  adminCenterLoginPage: async ({ adminTab, adminURL }, use) => {
    const adminCenterLoginPage = new AdminCenterLoginPage(adminTab, adminURL);
    await use(adminCenterLoginPage);
  },
  adminCenterTeamPage: async ({ adminTab }, use) => {
    const adminCenterTeamPage = new AdminCenterTeamPage(adminTab);
    await use(adminCenterTeamPage);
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
  redisCachePage: async ({ adminTab, adminURL }, use) => {
    const redisCachePage = new RedisCachePage(adminTab, adminURL);
    await use(redisCachePage);
  },
  teamMembersPage: async ({ adminTab }, use) => {
    const redisCachePage = new TeamMembersPage(adminTab);
    await use(redisCachePage);
  },
  accessControlPage: async ({ adminTab }, use) => {
    const accessControlPage = new AccessControlPage(adminTab);
    await use(accessControlPage);
  },
  analyticsPage: async ({ adminTab }, use) => {
    const analyticsPage = new AnalyticsPage(adminTab);
    await use(analyticsPage);
  },
  userMetricsPage: async ({ adminTab }, use) => {
    const userMetricsPage = new UserMetricsPage(adminTab);
    await use(userMetricsPage);
  },
  paginationComponent: async ({ adminTab }, use) => {
    const paginationComponent = new PaginationComponent(adminTab);
    await use(paginationComponent);
  },
  usersMapping: async ({ adminTab }, use) => {
    const client = new UsersMappingComponent(adminTab);
    await use(client);
  },
  teamSelection: async ({ adminTab }, use) => {
    const client = new TeamSelectionComponent(adminTab);
    await use(client);
  },
  addTeamMembers: async ({ adminTab }, use) => {
    const client = new AddTeamMemberComponent(adminTab);
    await use(client);
  },
  quickEditPage: async ({ adminTab, adminURL }, use) => {
    const quickEditPage = new QuickEditPage(adminTab, adminURL);
    await use(quickEditPage);
  },
  bulkUpload: async ({ adminTab }, use) => {
    const bulkUpload = new BulkUploadComponent(adminTab);
    await use(bulkUpload);
  },
  addAssistants: async ({ adminTab }, use) => {
    const client = new AddAssistantComponent(adminTab);
    await use(client);
  },
  headerComponent: async ({ adminTab }, use) => {
    const client = new HeaderComponent(adminTab);
    await use(client);
  },
  feedbackDashboardPage: async ({ adminTab }, use) => {
    const feedbackDashboardPage = new FeedbackDashboardPage(adminTab);
    await use(feedbackDashboardPage);
  },
  organizationsPage: async ({ adminTab }, use) => {
    const organizationsPage = new OrganizationsPage(adminTab);
    await use(organizationsPage);
  },
});
