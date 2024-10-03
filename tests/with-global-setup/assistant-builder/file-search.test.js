const { test } = require('@playwright/test');
const BaseTest = require('../../../base-test');
const { RightSideMenu } = require('../../../components/right-side-menu');
const { Assertions } = require('../../../utils/assertions');
const { Header } = require('../../../components/header');
const path = require('path');
const randomstring = require('randomstring');


const assistantName = "automationqa-" + randomstring.generate(2);
//const assistantName = "checkassistantQA";

test.describe('Create new assistant', () => {
    let baseTestInstance;
    let rightMenu;
    let assert;
    let header;

    test.beforeEach(async ({ page }) => {       
        const projectName = test.info().project.name; // Get the project name
        baseTestInstance = new BaseTest(page, projectName);

        // Initialize BaseTest and load session
        await baseTestInstance.setup();

        // Initialize page components
        rightMenu = new RightSideMenu(baseTestInstance.page);
        assert = new Assertions(baseTestInstance.page);
        header = new Header(baseTestInstance.page);

        //Calling Create new private assistant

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