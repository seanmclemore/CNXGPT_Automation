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
        
        this.addteamBtn = page.getByText('Add Team');
        this.admincenterlink = page.getByText('Admin Center');
        this.enterteamname = page.locator('input[name="model.TeamName"]');
        this.updateBtn = page.getByText('Update');
        this.goBackBtn = page.getByText('Go Back');
        this.deleteBtn = page.getByText('Delete Team');
        this.deleteConfirmBtn = page.getByRole('button', { name: 'Confirm' });
        this.renameBtn = page.getByText('Rename Team');

    }

    /*
   * This method is to add a new team passing teamname as a parameter  
   * @author Lalitha 
   */
    async AddTeam(teamname) {
        console.log("entered add team method");
        await new Promise(resolve => setTimeout(resolve, 5000));
        await this.addteamBtn.isVisible();
        await this.addteamBtn.click();
        await new Promise(resolve => setTimeout(resolve, 3000));
        await this.enterteamname.click();
        await this.page.locator('input[name="model.TeamName"]').fill(teamname);
        await new Promise(resolve => setTimeout(resolve, 5000));
        await this.updateBtn.click();
    }

    /*
    * This method is to edit an existing team name 
    * passing the existing "teamname" and "renameteam" to replace the existing teamname
    * @author Lalitha 
   */
    async EditTeam(teamName, renameTeam) {
        try {

            const isTeamPresent = await this.page.getByText(teamName, { exact: true }).isVisible();

            if (isTeamPresent) {
                console.log(`Team "${teamName}" found. Proceeding with rename.`);
                await new Promise(resolve => setTimeout(resolve, 3000));
                await this.page.getByText(teamName, { exact: true }).click();
                await new Promise(resolve => setTimeout(resolve, 3000));
                await this.renameBtn.click();
                await this.page.locator('input[name="model.TeamName"]').fill(renameTeam);
                await new Promise(resolve => setTimeout(resolve, 3000));
                await this.updateBtn.click();
                console.log(`Team renamed to "${renameTeam}" successfully.`);
            } else {
                console.log(`Team "${renameTeam}" not found. Cannot rename.`);
            }
        } catch (error) {
            console.error(`Error during team rename: ${error.message}`);
        }
    }

    /*
    * This method is to delete an existing team name 
    * passing the existing "renameteam" as a parameter to check for existance and perform delete function
    * @author Lalitha 
    */
    async DeleteTeam(renameTeam) {
        try {
            await new Promise(resolve => setTimeout(resolve, 5000));
            const isTeamPresent = await this.page.getByText(renameTeam, { exact: true }).isVisible();

            if (isTeamPresent) {
                console.log(`"Rename Team" element found. Proceeding with deletion.`);
                await new Promise(resolve => setTimeout(resolve, 5000));
                await this.page.getByText(renameTeam, { exact: true }).click();
                await new Promise(resolve => setTimeout(resolve, 3000));
                await this.deleteBtn.click();
                await new Promise(resolve => setTimeout(resolve, 5000));
                await this.deleteConfirmBtn.click();
                console.log(`Team "${renameTeam}" successfully deleted.`);
            } else {
                console.log(`Team "${renameTeam}" element not found. Cannot delete.`);
            }
        } catch (error) {
            console.error(`Error during team deletion: ${error.message}`);
        }

    }
}









