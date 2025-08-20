/**
 * @module Navigations
 * This test involves admin center pages such as teams,team assistant,Team configuration,Token Request
 * Redis cache navigation
 * @author Lalitha
 */

import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Test Admin Center Navigations",
  { tag: ["@feature=adminCenter-Navigation", "@adminCenterRegression"] },
  async () => {
    test.beforeEach(async ({ adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
    });

    test.afterEach(async ({ adminTab }) => {
      await adminTab.close();
    });

    // Test the "Teams" panel navigation and verify if a element button renders
    test(
      "IXHS-365: Navigate to the Teams page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ adminCenterLeftPanel, assert, adminCenterTeamPage }) => {
        await adminCenterLeftPanel.navigateToMenuByText("Teams");
        await assert.assertElementVisible(adminCenterTeamPage.addteamBtn);
      }
    );

    // Test the "Team Assistants" panel navigation and verify if a unique element renders
    test(
      "IXHS-364: navigate into the Team Assistants page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ adminCenterLeftPanel, assert, teamAssistantsPage }) => {
        await adminCenterLeftPanel.navigateToMenuByText("Team Assistants");
        await teamAssistantsPage.teamAssistantsTitle.waitFor({ state: "visible" });
        await assert.assertElementVisible(teamAssistantsPage.teamAssistantsTitle);
      }
    );

    // Test the "Team Configurations" panel navigation and verify if a unique element renders
    test(
      "IXHS-2682 Team Configurations page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ adminCenterLeftPanel, assert, teamConfigurationsPage }) => {
        await adminCenterLeftPanel.navigateToMenuByText("Team Configurations");
        await assert.assertElementVisible(teamConfigurationsPage.selectTeamDropdown);
      }
    );

    // Test the "Manage Assistants" panel navigation and verify if a unique element renders
    test(
      "Should be able to navigate into the Manage Assistants page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ adminCenterLeftPanel, assert, manageAssistantPage }) => {
        await adminCenterLeftPanel.navigateToMenuByText("Manage Assistants");
        await assert.assertElementVisible(manageAssistantPage.addAssistantBtn);
      }
    );

    // Test the "Token Requests" panel navigation and verify if a unique element renders
    test(
      "Should be able to navigate into the Token Requests page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ adminCenterLeftPanel, assert, tokenRequestsPage }) => {
        await adminCenterLeftPanel.navigateToMenuByText("Token Requests");
        await assert.assertElementVisible(tokenRequestsPage.searchBox);
      }
    );

    // Test the "Redis Cache" panel navigation and verify if a unique element renders
    test(
      "IXHS-: Redis Cache page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ adminCenterLeftPanel, assert, redisCachePage }) => {
        await adminCenterLeftPanel.navigateToMenuByText("Redis Cache");
        await redisCachePage.redisCacheTitle.waitFor({ state: "visible" });
        await assert.assertElementVisible(redisCachePage.redisCacheTitle);
      }
    );

    // Test the "Access control" panel navigation and verify if a unique element renders
    test(
      "IXHS-2681: Navigate to access control page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ adminCenterLeftPanel, assert, accessControlPage }) => {
        await adminCenterLeftPanel.navigateToMenuByTestId("access-control-nav-link");
        await accessControlPage.pageTitle.waitFor({ state: "visible" });
        await assert.assertElementVisible(accessControlPage.pageTitle);
      }
    );

    /**TODO: Analytics Page (Bug HGPT-745)
     * test("Should be able to navigate into the Analytics page", async () => {});
     */
  }
);
