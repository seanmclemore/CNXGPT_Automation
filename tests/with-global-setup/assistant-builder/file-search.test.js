const { test } = require('@playwright/test');
const { LoginPage } = require('../../../pages/login-page');
const { RightSideMenu } = require('../../../components/right-side-menu');
const { Assertions } = require('../../../utils/assertions');
const { Header } = require('../../../components/header');
const path = require('path');
let randomNum = Math.floor(Math.random() * 1000);
let assistantName = "QAFileUpload-" + randomNum;

test.describe('Upload Files from file search', () => {
    let loginPage;
    let rightMenu;
    let assert;
    let header;
    let page;

    test.beforeEach(async ({ page: p }) => {   
      page = p;
      loginPage = new LoginPage(page);
      rightMenu = new RightSideMenu(page);
      assert = new Assertions(page); 
      header = new Header(page);
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();

        await rightMenu.createNewPrivateAssistant(assistantName, "test", "test", "CX", "Private");
        const isDisplayed = await rightMenu.isConfirmationBannerDisplayed(assistantName, 5000);
        assert.assertTrue(isDisplayed, 'Confirmation message was not displayed after creating assistant');
    });

    test.afterEach(async () => {
      
        await page.waitForTimeout(3000);
    await rightMenu.clickDeleteButton(assistantName);
    console.log("Assistant deleted");
    await page.close();
       
    });

    test('Upload files from file search', async () => {
        try {            
            await header.selectAssistant(assistantName);
           // await page.waitForTimeout(8000);
            await rightMenu.fileSearchUpload22(assistantName);
            
           // await header.selectAssistant(assistantName);            
            await rightMenu.fileSearchVerify();
        } catch (error) {
            console.error('Error during assistant creation:', error);
            throw error; // Rethrow to indicate test failure
        }
    });
});