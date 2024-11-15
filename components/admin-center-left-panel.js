/**
 * Represents the left panel components of the admin center web application.
 * Provides methods to interact with elements in the left panel components.
 * @author Lalitha
 */

export class AdminCenterLeftPanel {
  constructor(page) {
    this.page = page;
    this.teamsMenu = page.getByText("Teams");
    this.teamAssistantMenu = page.getByText("Team Assistants");
    this.teamConfigMenu = page.getByText("Team Configurations");
  }

  /*
   * This method is to click on teams menu in the left panel
   * @author Lalitha
   */
  async clickOnteamAssistantMenu() {
    try {
      await this.teamAssistantMenu.waitFor({ state: "visible" });
      await this.teamAssistantMenu.click();
    } catch (error) {
      console.error("Error clicking on assistant menu:", error);
    }
  }
}
