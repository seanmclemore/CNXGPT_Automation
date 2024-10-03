/**
 * Represents the right sidebar section of the web application.
 * Provides methods to interact with elements within the sidebar.
 */
const { test,expect } = require('@playwright/test');
const { Actions } = require('../utils/actions');
const { Header } = require('../components/header');
const path = require('path');
const fs = require('fs');
const assistantsFilePath = path.join(__dirname, '../../test-data/assistants.json');
let actions;
let header;
export class RightSideMenu {
    constructor(page) {
    this.page = page;
    actions = new Actions(this.page);
    header = new Header(this.page);

       this.assistantBuilderBtn = page.getByRole('button', { name: 'Assistant Builder' })
       this.assistantListBtn = page.locator('[data-testid="select-dropdown-button"]').first();
       this.assistantName = page.locator('#name');
       this.assistantDescription = page.locator('#description');
       this.assistantInstructions = page.locator('#instructions');
       this.listbox = page.locator('ul[role="listbox"]');
       this.categoryListBtn = page.locator('[data-testid="select-dropdown-button"]').nth(1);
       this.sharedWithListBtn = page.locator('[data-testid="select-dropdown-button"]').nth(2);
       this.createBtn = page.getByRole('button', { name: 'Create', exact: true });
       this.deleteButton = page.getByRole('menuitem', { name: 'Delete Assistant' });       
       this.uploadBtn = page.locator('(//input[@type="file"])[3]');
       this.proceedBtn=page.getByText('Cancel');
       this.saveBtn=page.getByText('Save');
      
    }
   
      async goTocreateNewAssistantForm() {
        await this.assistantBuilderBtn.waitFor({ state: 'visible' });
        await this.assistantBuilderBtn.click();
        console.log('Clicked the assistantBuilderBtn button.');

       await this.assistantListBtn.waitFor({ state: 'visible' });
       await this.assistantListBtn.click();
       console.log('Clicked the assistantListBtn button.');

        await this.page.click('span:has-text("Create Assistant")');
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

      async selectCategory(category){
        
    await this.categoryListBtn.click();
    const optionLocator = this.page.getByRole('option', { name: category });
    await optionLocator.click();
    console.log('Selected category: '+category);
    actions.scrolldown();
    console.log('scrolled down');
      }

      async selectSharedWith(team){
        await this.sharedWithListBtn.click();
        await this.page.getByRole('option', { name: team }).click();
        console.log('selected shared with: '+team);
      }


      async createNewPrivateAssistant(name, description, instructions, category, team){
        await this.goTocreateNewAssistantForm();
        await this.fillNewAssistantForm(name, description, instructions);
        await this.selectCategory(category);
        await this.selectSharedWith(team);
        await this.createBtn.waitFor({ state: 'visible' });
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
    await this.page.locator('div').filter({ hasText: /^Save$/ }).getByRole('button').first().click();
    await this.deleteButton.waitFor({ state: 'visible' });
    await this.deleteButton.click();
    await this.page.getByRole('button', { name: 'Delete' }).click();
  }

  async  fileSearchUpload(assistantName) {
    console.log("Accessing filesearch");
    const maxUploadsPerRound = 10;
  
    try {
      const testdataFolder = path.join(__dirname, '../test-data');
     // await this.page.waitForTimeout(5000); // Adjust waiting time if needed
       
      const files = fs.readdirSync(testdataFolder);
      if (!files.length) {
        console.warn('No files found in the test data folder.');
        return; // Early exit if no files found
      } 
     
      for (let round = 0; round < Math.ceil(files.length / maxUploadsPerRound); round++) {
        const startIndex = round * maxUploadsPerRound;
        const endIndex = Math.min(startIndex + maxUploadsPerRound, files.length);
        const filesToUpload = files.slice(startIndex, endIndex);
  
        console.log(`Starting round ${round + 1} of ${Math.ceil(files.length / maxUploadsPerRound)}`);
  
       

        for (const file of filesToUpload) {
          const filePath = path.join(testdataFolder, file);
          console.log(`Processing file: ${filePath}`);
  
          try {
            await this.uploadBtn.setInputFiles(filePath);
            await this.saveBtn.click();          
  
          } catch (error) {
            console.error(`Error uploading file ${file}: ${error.message}`);
          }
        }
      }
  
      
    } catch (error) {
      console.error(`General error during upload process: ${error.message}`);
    } 
    
  }

  
  
  
      

  async fileSearchVerify(assistantName) {

    console.log("access VerifyUpload")
    const testdataFolder = path.join(__dirname, '../test-data');
    // Iterate over each file in the test data folder
    fs.readdirSync(testdataFolder).forEach(async (file) => {
      const filePath = path.join(testdataFolder, file);
      // Log the file path for debugging
      console.log(`Processing file: ${filePath}`);
      //const filename=await this.page.locator('//div[text()=file]').getByText;
      const filename = await this.page.getByText(file);
      console.log(file);
      try {
        await expect(filename).toBeVisible(file);
        console.log("Files Verified Successfully");
        //await this.page.waitForTimeout(30000);
      }
      catch {
        console.log("File not found ");
      }
    });


  }

}


