/**
 * Represents the right sidebar section of the web application.
 * Provides methods to interact with elements within the sidebar.
 */
const { Actions } = require('../utils/actions');
const { Header } = require('../components/header');
let actions;
let header;
export class RightSideMenu {
    constructor(page) {
    this.page = page;
    actions = new Actions(this.page);
    header = new Header(this.page);

       this.assistantBuilderBtn = page.getByRole('button', { name: 'Assistant Builder' })
       this.assistantListBtn = page.locator('[data-testid="select-dropdown-button"]').first();
       this.createAssistantBtn = page.getByLabel('Create Assistant').getByText('Create Assistant');
       this.assistantName = page.locator('#name');
       this.assistantDescription = page.locator('#description');
       this.assistantInstructions = page.locator('#instructions');
       this.listbox = page.locator('ul[role="listbox"]');
       this.categoryListBtn = page.locator('[data-testid="select-dropdown-button"]').nth(1);
       this.sharedWithListBtn = page.locator('[data-testid="select-dropdown-button"]').nth(2);
       this.createBtn = page.getByRole('button', { name: 'Create', exact: true });
       this.deleteButton = page.getByRole('menuitem', { name: 'Delete Assistant' });
       this.fileUploadCodeInterpreterBtn =  page.locator('button input').first();
      
    }
   
      async goTocreateNewAssistantForm() {
        await this.assistantBuilderBtn.waitFor({ state: 'visible' });
        await this.assistantBuilderBtn.click();
        console.log('Clicked the assistantBuilderBtn button.');

       await this.assistantListBtn.waitFor({ state: 'visible' });
       await this.assistantListBtn.click();
       console.log('Clicked the assistantListBtn button.');

       await this.createAssistantBtn.click();
        //await this.page.click('span:has-text("Create Assistant")');
        console.log('Clicked the createAssistantBtn button.');
      }

      async fillNewAssistantForm(name, description, instructions) {
        await this.assistantName.fill(name);
        console.log('Entered name');

        await this.assistantDescription.fill(description);
        console.log('Entered description');

        await this.assistantInstructions.fill(instructions);
        console.log('Entered instructions');
      }

  async selectCategory(category) {

    await this.categoryListBtn.click();
    const optionLocator = await this.page.getByRole('option', { name: category }).click();
    console.log('Selected category: ' + category);
    // actions.scrolldown();
    // console.log('scrolled down');
    await this.page.getByTestId('select-dropdown-button').nth(1).press('Tab');
  }

  async selectSharedWith(team) {
    await this.sharedWithListBtn.click();
    await this.page.getByRole('option', { name: team }).click();
    console.log('selected shared with: ' + team);
    await this.page.getByTestId('select-dropdown-button').nth(2).press('Tab');
  }


      async createNewPrivateAssistant(name, description, instructions, category, team){
        await this.goTocreateNewAssistantForm();
        await this.fillNewAssistantForm(name, description, instructions);
        await this.selectCategory(category);
        await this.selectSharedWith(team);
        await this.createBtn.click();
      }

      async isConfirmationBannerDisplayed(assistantName,timeout = 10000){
        const confirmationText = "Successfully created "+assistantName;

        console.log('searching message: '+confirmationText);
    const parentDivLocator = this.page.locator('div[role="alert"]');  

    try {
      const nestedDivLocator = parentDivLocator.locator(`div.whitespace-pre-wrap.text-left:has-text("${confirmationText}")`);
      await nestedDivLocator.waitFor({ state: 'visible', timeout });
      console.log('Found confirmation message:'+ confirmationText);
      return true; 
    } catch (error) {
      return false; 
    }
  }

  async isupdatedConfirmationBannerDisplayed(assistantName,timeout = 10000){
    const confirmationText = "Successfully updated "+assistantName;

    console.log('searching message: '+confirmationText);
const parentDivLocator = this.page.locator('div[role="alert"]');  

try {
  const nestedDivLocator = parentDivLocator.locator(`div.whitespace-pre-wrap.text-left:has-text("${confirmationText}")`);
  await nestedDivLocator.waitFor({ state: 'visible', timeout });
  console.log('Found confirmation message:'+ confirmationText);
  return true; 
} catch (error) {
  return false; 
}
}
  async deleteAssistant(assistantName){
    await header.selectAssistant(assistantName);
    //assitant panel is hidden
    //it is clicking on save button instead of delete menu
    await this.page.locator('div').filter({ hasText: /^Save$/ }).getByRole('button').first().click();
    await this.deleteButton.waitFor({ state: 'visible' });
    await this.deleteButton.click();
    await this.page.getByRole('button', { name: 'Delete' }).click();
  }

  async uploadFileUnderCodeInterpreter(filePath){
    await this.fileUploadCodeInterpreterBtn.setInputFiles(filePath);
  }

  async searchAndSelectAssistant(assistantName) {
   // await this.page.getByRole('button', { name: 'Assistant Builder' }).click();
   await this.assistantListBtn.waitFor({state:'visible'});
   await this.assistantListBtn.click();
    await this.page.getByRole('button', { name: 'Create Assistant' }).click();
    await this.page.getByPlaceholder('Search assistants by name').fill(assistantName);
    await this.page.locator('span', { hasText: assistantName }).nth(1).click();
  }

  /**
   * This method will delete the private assistant
   * @param {string} assistantName - assistant name
   */
  async clickDeleteButton(assistantName){
    await this.page.locator('button[aria-haspopup="dialog"]').nth(2).click();
    await this.deleteButton.waitFor({ state: 'visible'});
    await this.deleteButton.click();
    await this.page.getByRole('button', { name: 'Delete' }).click();
  }

  }

