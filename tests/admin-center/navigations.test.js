/**
 * @module Navigations
 */

import { test } from "@playwright/test";
import { PageFactory } from "../../components/pageFactory";
import { Assertions } from "../../utils/assertions";

test.describe(
  "Test Admin Center Navigations",
  { tag: ["@feature=adminCenter-Navigation", "@adminCenterRegression"] },
  () => {
    let assert;
    let factory;
    let adminCenterloginPage;
    let adminCenterLeftMenu;
    let teamsPage;
    let teamAssistantsPage;
    let teamConfigurationsPage;
    let manageAssistantsPage;
    let tokenRequestsPage;
    let redisCachePage;

    test.beforeEach(async ({ page }) => {
      factory = new PageFactory(page);
      assert = new Assertions(page);

      adminCenterloginPage = factory.createPage("adminCenterlogin");
      adminCenterLeftMenu = factory.createComponent("adminCenterLeftPanel");
      teamsPage = factory.createPage("adminCenterTeams");
      teamAssistantsPage = factory.createPage("teamAssistantPage");
      teamConfigurationsPage = factory.createPage("teamConfigurationsPage");
      manageAssistantsPage = factory.createPage("manageAssistantPage");
      tokenRequestsPage = factory.createPage("tokenRequestsPage");
      redisCachePage = factory.createPage("redisCachePage");

      await adminCenterloginPage.navigateToAdminLogin();
    });

    test.afterEach(async ({ page }) => {
      await page.close();
    });

    // Test the "Teams" panel navigation and verify if a element button renders
    test(
      "Should be able to navigate into the Teams page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async () => {
        await adminCenterLeftMenu.navigateToMenuByText("Teams");
        await assert.assertElementVisible(teamsPage.addteamBtn);
      }
    );

    // Test the "Team Assistants" panel navigation and verify if a unique element renders
    test(
      "Should be able to navigate into the Team Assistants page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async () => {
        await adminCenterLeftMenu.navigateToMenuByText("Team Assistants");
        await assert.assertElementVisible(teamAssistantsPage.refreshBtn);
      }
    );

    // Test the "Team Configurations" panel navigation and verify if a unique element renders
    test(
      "Should be able to navigate into the Team Configurations page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async () => {
        await adminCenterLeftMenu.navigateToMenuByText("Team Configurations");
        await assert.assertElementVisible(teamConfigurationsPage.selectTeamDropdown);
      }
    );

    // Test the "Manage Assistants" panel navigation and verify if a unique element renders
    test(
      "Should be able to navigate into the Manage Assistants page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async () => {
        await adminCenterLeftMenu.navigateToMenuByText("Manage Assistants");
        await assert.assertElementVisible(manageAssistantsPage.addAssistantBtn);
      }
    );

    // Test the "Token Requests" panel navigation and verify if a unique element renders
    test(
      "Should be able to navigate into the Token Requests page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async () => {
        await adminCenterLeftMenu.navigateToMenuByText("Token Requests");
        await assert.assertElementVisible(tokenRequestsPage.searchBox);
      }
    );

    // Test the "Redis Cache" panel navigation and verify if a unique element renders
    test(
      "Should be able to navigate into the Redis Cache page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async () => {
        await adminCenterLeftMenu.navigateToMenuByText("Redis Cache");
        await assert.assertElementVisible(redisCachePage.searchBox);
      }
    );

    /**TODO: Analytics Page (Bug HGPT-745)
     * test("Should be able to navigate into the Analytics page", async () => {});
     */
  }
);
