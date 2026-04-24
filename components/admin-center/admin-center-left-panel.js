import { waitForLoader } from "../../utils/admin-center-helper";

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
    this.manageAssistantsMenu = page.getByRole("link", { name: "Manage Assistants" });
    this.tokenRequestsMenu = page.getByRole("link", { name: "Token Requests" });
    this.redisCacheMenu = page.getByRole("link", { name: "Redis Cache" });
    this.dbConnectionMenu = page.getByRole("link", { name: "DB Connection" });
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
