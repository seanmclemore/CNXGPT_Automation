/**
 * Represents the right sidebar section of the web application.
 * Provides methods to interact with elements within the sidebar.
 */
const { Actions } = require('../utils/actions');
const { Header } = require('../components/header');
let actions;
let header;
const path = require('path');
const fs = require('fs');
//const assistantsFilePath = path.join(__dirname, '../../test-data/assistants.json');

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
       this.createAssistantBtn = page.locator('.ml-4.flex.h-6.items-center.gap-1.text-lg.text-gray-800.dark\\:text-gray-100').filter({ hasText: 'Create Assistant' });
       this.fileUploadCodeInterpreterBtn =  page.locator('button input').first();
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

       await this.createAssistantBtn.waitFor({ state: 'visible', timeout: 5000 });
       await this.createAssistantBtn.click();
       console.log('Clicked the createAssistantBtn button.');
      }

/**
 * Fills out the form to create a new assistant with the provided details.
 *
 * This method performs the following actions:
 * 1. Fills in the assistant's name.
 * 2. Fills in the assistant's description.
 * 3. Fills in the assistant's instructions.
 *
 * Log messages are provided for each step to track progress.
 *
 * @async
 * @param {string} name - The name of the new assistant.
 * @param {string} description - A brief description of the assistant.
 * @param {string} instructions - Instructions for the assistant.
 * @author {Sean Mclemore}
 */
      async fillNewAssistantForm(name, description, instructions) {
        await this.assistantName.fill(name);
        console.log('Entered name');

        await this.assistantDescription.fill(description);
        console.log('Entered description');

        await this.assistantInstructions.fill(instructions);
        console.log('Entered instructions');
      }

/**
 * Selects a category from a dropdown list.
 *
 * This method performs the following actions:
 * 1. Clicks the category list button to open the dropdown.
 * 2. Selects the specified category by its name.
 * 3. Presses the "Tab" key to move focus away from the dropdown.
 *
 * A log message confirms the selected category.
 *
 * @async
 * @param {string} category - The name of the category to be selected.
 * @author Sean Mclemore
 */
  async selectCategory(category) {
    await this.categoryListBtn.click();
    await this.page.getByRole('option', { name: category }).click();
    console.log('Selected category: ' + category);
    await this.page.getByTestId('select-dropdown-button').nth(1).press('Tab');
  }

  
  async selectSharedWith(team) {
    await this.sharedWithListBtn.click();
    await this.page.getByRole('option', { name: team }).click();
    console.log('selected shared with: ' + team);
    await this.page.getByTestId('select-dropdown-button').nth(2).press('Tab');
  }

/**
 * Creates a new private assistant by filling out the form and submitting it.
 *
 * This method performs the following actions:
 * 1. Navigates to the form to create a new assistant.
 * 2. Fills in the assistant's name, description, and instructions.
 * 3. Selects a category for the assistant.
 * 4. Selects the team or group to share the assistant with.
 * 5. Clicks the "Create" button to submit the form and create the assistant.
 *
 * @async
 * @param {string} name - The name of the new assistant.
 * @param {string} description - A brief description of the assistant.
 * @param {string} instructions - Instructions for the assistant.
 * @param {string} category - The category to assign to the assistant.
 * @param {string} team - The team or group to share the assistant with.
 * @returns {Promise<void>} - Resolves when the assistant has been created.
 * @author Sean Mclemore
 */
      async createNewPrivateAssistant(name, description, instructions, category, team){
        await this.goTocreateNewAssistantForm();
        await this.fillNewAssistantForm(name, description, instructions);
        await this.selectCategory(category);
        await this.selectSharedWith(team);
        await this.createBtn.click();
      }

/**
 * Checks if the confirmation banner is displayed for the creation of a new assistant.
 *
 * This method searches for a confirmation message indicating that the assistant 
 * has been successfully created. It waits for the message to become visible 
 * within the specified timeout.
 *
 * If the message is found, it logs the confirmation and returns `true`. 
 * Otherwise, it returns `false`.
 *
 * @async
 * @param {string} assistantName - The name of the assistant to look for in the confirmation message.
 * @param {number} [timeout=10000] - The maximum time to wait for the confirmation banner to appear (default is 10 seconds).
 * @returns {Promise<boolean>} - Resolves to `true` if the confirmation message is displayed, otherwise `false`.
 * @author Sean Mclemore
 */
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

  /**
 * Checks if the "Successfully updated" confirmation banner is displayed for the given assistant.
 *
 * This method searches for a confirmation message that includes the assistant's name within an alert banner.
 * It waits for the message to become visible within the specified timeout.
 *
 * If the message is found, it logs the confirmation and returns `true`. Otherwise, it returns `false`.
 *
 * @async
 * @param {string} assistantName - The name of the assistant in the confirmation message.
 * @param {number} [timeout=10000] - The maximum time to wait for the confirmation banner to appear (default is 10 seconds).
 * @returns {Promise<boolean>} - Resolves to `true` if the confirmation message is displayed, otherwise `false`.
 * @author Sean Mclemore
 */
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

/**
 * Deletes an assistant by selecting it from the header and confirming the deletion.
 *
 * This method performs the following actions:
 * 1. Selects the assistant by its name from the header.
 * 2. Clicks the "Save" button associated with the assistant.
 * 3. Waits for the delete button to become visible and clicks it.
 * 4. Confirms the deletion by clicking the "Delete" button in the confirmation dialog.
 *
 * @async
 * @param {string} assistantName - The name of the assistant to be deleted.
 * @returns {Promise<void>} - Resolves when the assistant has been deleted.
 * @author Sean Mclemore
 */
  async deleteAssistant(assistantName){
    await header.selectAssistant(assistantName);
    //assitant panel is hidden
    //it is clicking on save button instead of delete menu
    await this.page.locator('div').filter({ hasText: /^Save$/ }).getByRole('button').first().click();
    await this.deleteButton.waitFor({ state: 'visible' });
    await this.deleteButton.click();
    await this.page.getByRole('button', { name: 'Delete' }).click();
    console.log('Deleted assistant:'+ assistantName);
  }

  async uploadFileUnderCodeInterpreter(filePath){
    await this.fileUploadCodeInterpreterBtn.setInputFiles(filePath);
  }

  async searchAndSelectAssistant(assistantName) {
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
    await this.page.locator("//div[@class='flex items-center justify-end gap-2']//button[@aria-haspopup='dialog']").click();
    await this.deleteButton.waitFor({ state: 'visible'});
    await this.deleteButton.click();
    await this.page.getByRole('button', { name: 'Delete' }).click();
  }


  async  fileSearchUpload() {
    console.log("Accessing filesearch");
    const maxUploadsPerRound = 3;
  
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
            await this.page.getByRole('alert', { name: 'Successfully updated' }).waitFor({ state: 'visible', timeout: 10000 });
          } catch (error) {
            console.error(`Error uploading file ${file}: ${error.message}`);
          }
        }
      }
  
      
    } catch (error) {
      console.error(`General error during upload process: ${error.message}`);
    } 
    
  }

  async fileSearchUpload22() {
    const testdataFolder = path.join(__dirname, '../test-data');
    // Limit to the first 4 files
    const filesToUpload = fs.readdirSync(testdataFolder).slice(0, 4); 

    if (!filesToUpload.length) {
        console.warn('No files found in the test data folder.');
        return;
    }

    for (let i = 0; i < filesToUpload.length; i++) {
        const fileName = filesToUpload[i];
        const filePath = path.join(testdataFolder, fileName);
        console.log(`Uploading file: ${filePath}`);

        try {
            await this.uploadBtn.setInputFiles(filePath);
            console.log('File uploaded successfully');

            await this.saveBtn.waitFor({ state: 'visible' });
            await this.saveBtn.click();
            await this.page.getByRole('alert').waitFor({ state: 'visible' });
            console.log(`Upload confirmation received for: ${fileName}`);

        } catch (error) {
            console.error(`Error during upload of ${fileName}: ${error.message}`);
        }

        // If this is the last file, wait for the save button to be enabled
        if (i === filesToUpload.length - 1) {
            console.log('Waiting for save button to be enabled...');
            console.log('Waiting for 2 seconds...');
            await this.page.waitForTimeout(2000);
        }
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

  async deleteUploadedFile(){
    await this.page.locator('//div[@class="group relative inline-block text-sm text-black/70 dark:text-white/90"][1]/button[1]').click();
  }

  async checkFileCount(){
    const fileCount = await this.page.locator('//div[@class = "group relative inline-block text-sm text-black/70 dark:text-white/90"]').count();
    return fileCount;

  }

}