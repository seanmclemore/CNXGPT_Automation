const { test } = require('@playwright/test');
const BaseTest = require('../../../base-test');
const { RightSideMenu } = require('../../../components/right-side-menu');
const { Assertions } = require('../../../utils/assertions');
let randomNum = Math.floor(Math.random() * 1000);
let assistantName = "automation" + randomNum;

test.describe('Create new assistant @regression', () => {
    let baseTestInstance;
    let rightMenu;
    let assert;
    

    test.beforeEach(async ({ page }) => {
        const projectName = test.info().project.name; // Get the project name
        baseTestInstance = new BaseTest(page, projectName);
        
        // Initialize BaseTest and load session
        await baseTestInstance.setup();

        // Initialize page components
        rightMenu = new RightSideMenu(baseTestInstance.page);
        assert = new Assertions(baseTestInstance.page);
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
            await rightMenu.createNewPrivateAssistant(assistantName, "test", "test", "CX", "Private");
            const isDisplayed = await rightMenu.isConfirmationBannerDisplayed(assistantName, 5000);
            assert.assertTrue(isDisplayed, 'Confirmation message was not displayed after creating assistant');
        } catch (error) {
            console.error('Error during assistant creation:', error);
            throw error; // Rethrow to indicate test failure
        }
    });
});