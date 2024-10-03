const { test } = require('@playwright/test');
const { LoginPage } = require('../../../pages/login-page');
//const BaseTest = require('../../../base-test');
const { RightSideMenu } = require('../../../components/right-side-menu');
const { Assertions } = require('../../../utils/assertions');
const { Header } = require('../../../components/header');
const path = require('path');
let randomNum = Math.floor(Math.random() * 1000);
let assistantName = "automationqa" + randomNum;

//const assistantName = "automationqa-" + randomstring.generate(2);
//const assistantName = "checkassistantQA";

test.describe('Create new assistant', () => {
    let loginPage;
    let baseTestInstance;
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
        if (rightMenu) {
         await rightMenu.deleteAssistant(assistantName);
         }
        if (baseTestInstance) {
          await baseTestInstance.teardown();
         }
    });

    test('Create a new private assistant', async () => {
        try {            
            await header.selectAssistant(assistantName);
           // await page.waitForTimeout(8000);
            await rightMenu.fileSearchUpload(assistantName);
            
            await header.selectAssistant(assistantName);            
            await rightMenu.fileSearchVerify(assistantName);
        } catch (error) {
            console.error('Error during assistant creation:', error);
            throw error; // Rethrow to indicate test failure
        }
    });
});