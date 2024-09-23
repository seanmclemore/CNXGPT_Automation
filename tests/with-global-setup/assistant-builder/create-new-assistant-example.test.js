const { LoginPage } = require('../../../pages/login-page');

const { test, expect } = require('@playwright/test');
const { RightSideMenu } = require('../../../components/right-side-menu');
const { Header } = require('../../../components/header');
const { Assertions } = require('../../../utils/assertions');
const assistantName = "automation01";

test.describe('Create new assistant', () => {
    let loginPage;
    let rightMenu;
    let assert;
    let page;
    let header;
  
    test.beforeEach(async ({ page: p }) => {
      page = p;
      loginPage = new LoginPage(page);
      rightMenu = new RightSideMenu(page);
      assert = new Assertions(page); 
      header = new Header(page);
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test.afterEach(async () => {
      await rightMenu.deleteAssistant(assistantName);
    });

    /*
     TODO: fix test after bug gets fixed.
     BUG 535 - Issues when creating a private assistant
     //The test fails because user is not allowed to create a private assistant if an assistant isn't selected first.
    */
    test('Create a new private assistant', async ({ page }) => {
        console.log('Running test');
        await rightMenu.goTocreateNewAssistantForm();
    
        await rightMenu.fillNewAssistantForm(assistantName, "test", "test");

        await rightMenu.selectCategory("CX");

        await rightMenu.selectSharedWith("Private");
        

        await rightMenu.createBtn.click();
        const isDisplayed = await rightMenu.isConfirmationBannerDisplayed(assistantName, 5000);
        assert.assertTrue(isDisplayed, 'confirmation message was not displayed after creating assistant');


       
      });
    
     /* 
      await page.reload({ waitUntil: 'networkidle' });
      await header.selectAssistant(assistantName);
      
      // Proceed to update the assistant
     // await rightMenu.goToUpdateAssistantForm(assistantName); // Navigate to the update form
     await rightMenu.assistantBuilderBtn.click();
     await rightMenu.fillNewAssistantForm(assistantName, "test2", "test2"); // Fill out the update form
      await rightMenu.saveBtn.click(); // Save the changes
      const isDisplayed2 = await rightMenu.isupdatedConfirmationBannerDisplayed(assistantName, 5000);
      assert.assertTrue(isDisplayed2, 'Update confirmation message was not displayed after updating');
*/

     
   

    
  
});