/**
 * This component contains all elements of add, rename and delete Teams under Teams menu
 * Provides methods to interact with elements within the teams page.
 * Validate add, rename and delete Teams
 * In this class there is a constructor for the TeamAssistant class
 * Takes a Playwright page object as input
 * Define element locators for various UI elements in the TeamAssistants left menu in the admin center UI
 * @author Lalitha
 */

export class AdminCenterTeamPage {
  constructor(page) {
    this.page = page;
    //ToBe used for other pages
    // this.profile = page.getByTestId('nav-user');
    // this.adminCenterLink = page.getByText('Admin Center');
    // this.newAssistantSearch = page.locator("input[@type='text']").first();
    // this.approveBtn = page.getByText('Approve');
    // this.rejectBtn = page.getByText('Reject');
    // this.removeBtn = page.getByText('Remove');
    // this.activeAssistant = page.getByText('Active assistants');

    this.addteamBtn = page.getByText("Add Team");    
    this.admincenterlink = page.getByText("Admin Center");
    this.enterteamname = page.locator('input[name="model.TeamName"]');
    this.updateBtn = page.getByText("Update");
    this.goBackBtn = page.getByText("Go Back");
    this.deleteBtn = page.getByText("Delete Team");
    this.deleteConfirmBtn = page.getByRole("button", { name: "Confirm" });
    this.renameBtn = page.getByText("Rename Team");
    this.addTeamMemberBtn = page.getByText("Add Team Member");
    this.memberSearch = page.locator(".form-control");
    this.addmemberSearch = page.getByRole("button", { name: "Add",exact: true});
    this.itemsperpage = page.getByRole("textbox", { name: "Items per page" });
    this.gotopage = page.getByRole("textbox", { name: "Go to page" });
   //this.itemsperpage = page.locator('div:has-text("Items per page") input');
    this.itemsperpage =page.getByRole('Textbox').nth(2);
  }

  /*
   * This method is to add a new team passing teamname as a parameter
   * @author Lalitha
   */
  async addTeam(teamname) {
    console.log("entered add team method");  
    await new Promise((resolve) => setTimeout(resolve, 3000));      
    await this.addteamBtn.click();    
    await this.enterteamname.waitFor({ state: "visible" });
    await this.enterteamname.click();
    await this.page.locator('input[name="model.TeamName"]').fill(teamname);
    await this.enterteamname.waitFor({ state: "visible" });
    await this.updateBtn.click();
    
  }

  /*
   * This method is to edit an existing team name
   * passing the existing "teamname" and "renameteam" to replace the existing teamname
   * @author Lalitha
   */
  async editTeam(teamName, renameTeam) {
    try {
      const isTeamPresent = await this.page
        .getByText(teamName, { exact: true })
        .isVisible();

      if (isTeamPresent) {
        console.log(`Team "${teamName}" found. Proceeding with rename.`);        
        await this.page.getByText(teamName, { exact: true }).click();        
        await this.renameBtn.waitFor({ state: "visible" });
        await this.renameBtn.click();
        await this.page
          .locator('input[name="model.TeamName"]')
          .fill(renameTeam);
        await this.updateBtn.waitFor({ state: "visible" });       
        await this.updateBtn.click();
        console.log(`Team renamed to "${renameTeam}" successfully.`);
      } else {
        console.log(`Team "${renameTeam}" not found. Cannot rename.`);
      }
    } catch (error) {
      console.error(`Error during team rename: ${error.message}`);
    }
    console.log("Rename team Test Completed");
  }

  /*
   * This method is to delete an existing team name
   * passing the existing "renameteam" as a parameter to check for existance and perform delete function
   * @author Lalitha
   */
  async deleteTeam(renameTeam) {
    try {
      await this.goBackBtn.waitFor({ state: "visible" });
      await this.goBackBtn.click();     
      const isTeamPresent = await this.page
        .getByText(renameTeam, { exact: true })
        .isVisible();

      if (isTeamPresent) {
        console.log(`"Rename Team" element found. Proceeding with deletion.`);       
        await this.page.getByText(renameTeam, { exact: true }).click();        
        await this.deleteBtn.waitFor({ state: "visible" });
        await this.deleteBtn.click();       
        await this.deleteConfirmBtn.waitFor({ state: "visible" });
        await this.deleteConfirmBtn.click();
        console.log(`Team "${renameTeam}" successfully deleted.`);
      } else {
        console.log(`Team "${renameTeam}" element not found. Cannot delete.`);
      }
    } catch (error) {
      console.error(`Error during team deletion: ${error.message}`);
    }
    console.log("Delete team Test Completed");
  }
  
}
