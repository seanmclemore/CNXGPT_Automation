import { waitForLoader } from "../../utils/admin-center-helper";
import config from "../../playwright.config.js";
const { adminURL } = config.use;

/**
 * Represents the left panel components of the admin center web application.
 * Provides methods to interact with elements in the left panel components.
 * @author Lalitha
 */
export class AdminCenterLeftPanel {
  constructor(page) {
    this.page = page;
    this.setPage(this.page);
  }

  setPage(page) {
    this.page = page;
    this.teamsMenu = page.getByRole("link", { name: "Teams" });
    this.teamAssistantMenu = page.getByRole("link", { name: "Team Assistants" });
    this.teamConfigMenu = page.getByRole("link", { name: "Team Configurations" });
    this.manageAssistantsMenu = page.getByRole("link", { name: "Manage Assistants" });
    this.tokenRequestsMenu = page.getByRole("link", { name: "Token Requests" });
    this.redisCacheMenu = page.getByRole("link", { name: "Redis Cache" });
    this.analyticsMenu = page.getByRole("link", { name: "Analytics" });
    this.userProfile = page.getByTestId("nav-user");
    this.profileAdminCenter = page.locator('div[role="menuitem"]:has(a:text("Admin Center"))');
  }

  /*
   * This method is to click on team menu in the left panel
   * @author Lalitha
   */
  async clickOnteamMenu() {
    try {
      await this.teamsMenu.click();
      await waitForLoader(this.page);
      console.log("navigation to Teams page completed.");
    } catch (error) {
      console.error("Error clicking on team menu:", error);
    }
  }

  /*
   * This method is to click on team assistant menu in the left panel
   * @author Lalitha
   */
  async clickOnTeamAssistantMenu() {
    try {
      await this.teamAssistantMenu.click();
      await waitForLoader(this.page);
    } catch (error) {
      console.error("Error clicking on team assistant menu:", error);
    }
  }

  async clickOnManageAssistantMenu() {
    try {
      await this.manageAssistantsMenu.click();
      await waitForLoader(this.page);
    } catch (error) {
      console.error("Error clicking on team assistant menu:", error);
    }
  }

  /**
   * Navigates to the "Team Assistants" page and waits for the necessary elements to load.
   *
   * This method performs the following actions:
   * 1. Navigates to the `/team-assistants` page using the `goto()` function with a `waitUntil` option set to `domcontentloaded`.
   * 2. Waits for the page to load and for the required elements to be visible using locators.
   * 3. Waits for the page to stabilize and the target elements to be visible.
   *
   * **Note:**
   * - The method uses `waitForTimeout(3000)` to introduce a manual delay (in ms) to accommodate the time for any additional dynamic content or slow-loading elements. This is necessary due to issues where page content is reloading unexpectedly.
   * - The method uses `locator.waitFor({ state: "visible" })` to ensure that the page content is rendered and the target element is visible.
   *
   * @async
   * @function navigateToTeamsAssistantUrl
   *
   * @example
   * await navigateToTeamsAssistantUrl();
   * @author Sean Mclemore
   */
  async navigateToTeamsAssistantUrl() {
    console.log("navigate to teams assistant page...");
    await this.page.goto(`${adminURL}/team-assistants`);
    const pageTitleLbl = this.page.locator("div.divTableCell").first();
    await this.page.waitForTimeout(3000);
    await pageTitleLbl.waitFor({ state: "visible" });
    await this.page.waitForSelector("div.divTableCell");
    console.log("navigation to teams assistant completed.");
  }

  /**
   * Navigates to the "Team configurations" page and waits for the necessary elements to load.
   *
   * This method performs the following actions:
   * 1. Navigates to the `/team-configurations` page using the `goto()` function with a `waitUntil` option set to `domcontentloaded`.
   * 2. Waits for the page to load and for the required elements to be visible using locators.
   * 3. Waits for the page to stabilize and the target elements to be visible.
   *
   * **Note:**
   * - The method uses `waitForTimeout(3000)` to introduce a manual delay (in ms) to accommodate the time for any additional dynamic content or slow-loading elements. This is necessary due to issues where page content is reloading unexpectedly.
   * - The method uses `locator.waitFor({ state: "visible" })` to ensure that the page content is rendered and the target element is visible.
   *
   * @async
   * @function navigateToTeamConfigurationsUrl
   *
   * @example
   * await navigateToTeamConfigurationsUrl();
   * @author Sean Mclemore
   */
  async navigateToTeamConfigurationsUrl() {
    console.log("navigate to team configuration page...");
    await this.page.goto(`${adminURL}/team-configurations`);
    const pageTitleLbl = this.page.locator("div.col-4.config-div").first();
    await this.page.waitForTimeout(3000);
    await this.page.waitForLoadState("domcontentloaded");
    await pageTitleLbl.waitFor({ state: "visible" });
    console.log("navigation to team configuration completed.");
  }

  /**
   * Navigates to the "manage assistants" page and waits for the necessary elements to load.
   *
   * This method performs the following actions:
   * 1. Navigates to the `/manageassistants` page using the `goto()` function with a `waitUntil` option set to `domcontentloaded`.
   * 2. Waits for the page to load and for the required elements to be visible using locators.
   * 3. Waits for the page to stabilize and the target elements to be visible.
   *
   * **Note:**
   * - The method uses `waitForTimeout(3000)` to introduce a manual delay (in ms) to accommodate the time for any additional dynamic content or slow-loading elements. This is necessary due to issues where page content is reloading unexpectedly.
   * - The method uses `locator.waitFor({ state: "visible" })` to ensure that the page content is rendered and the target element is visible.
   *
   * @async
   * @function navigateToManageAssistantsUrl
   *
   * @example
   * await navigateToManageAssistantsUrl();
   * @author Sean Mclemore
   */
  async navigateToManageAssistantsUrl() {
    console.log("navigate to manage assistants page...");
    await this.page.goto(`${adminURL}/manageassistants`);
    const pageTableRow = this.page.locator("div.divTableRow").first();
    await this.page.waitForTimeout(3000);
    await this.page.waitForLoadState("domcontentloaded");
    await pageTableRow.waitFor({ state: "visible" });
    console.log("navigation to manage assistants completed.");
  }

  /**
   * Clicks a menu item based on the provided name.
   * @param {string} menuName - The name of the menu to click.
   */
  async navigateToMenuByText(menuName) {
    try {
      console.log("navigate to ", menuName);
      const menu = this.page.getByRole("link", { name: menuName });
      await menu.click();
      console.log("navigated ", menuName);
    } catch (error) {
      console.error(`Failed to click on the menu: ${menuName}. Error: ${error.message}`);
      throw error;
    }
  }
  async navigateToMenuByTestId(menuName, expectedTitle) {
    try {
      const menu = this.page.getByTestId(menuName);
      await menu.waitFor({ state: "visible" });
      await menu.click();
      await this.page.waitForSelector(`div.pageTitle:text("${expectedTitle}")`, { timeout: 15000 });
      console.log("On Access Control page, page title is visible");
      console.log(`Successfully navigated to menu: ${menuName}`);
    } catch (error) {
      console.error(`Failed to click on the menu: ${menuName}. Error: ${error.message}`);
      throw error;
    }
  }

  /*
   * This method is to click on token request menu in the left panel
   * @author Lalitha
   */
  async clickOnTokenRequestMenu() {
    try {
      await this.tokenRequestsMenu.click();
      await waitForLoader(this.page);
      console.log("navigation to TokenRequest page completed.");
    } catch (error) {
      console.error("Error clicking on token request menu:", error);
    }
  }
}
