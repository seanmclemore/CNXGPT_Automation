const { test } = require('@playwright/test');
const BaseTest = require('../../../base-test');
const { RightSideMenu } = require('../../../components/right-side-menu');
const { Assertions } = require('../../../utils/assertions');
const { Header } = require('../../../components/header');
const path = require('path');
const randomstring = require('randomstring');


const assistantName = "automationqa-" + randomstring.generate(2);

async function fetchFilePath() {
    try {

        const testdataFolderPath = path.resolve(__dirname, '../../../test-data');
        console.log('File paths:', testdataFolderPath);
        // Return file paths for use in test methods
        return testdataFolderPath;
    } catch (error) {
        console.error('Error obtaining file paths:', error);
    }


}

test.describe('TC: assistant builder-File Search Upload', async () => {
    let baseTestInstance;
    let rightMenu;
    let assert;
    let header;
    const fileList = await fetchFilePath();
    console.log(fileList);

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



    test('TC: assistant builder- File Upload and Verify', async () => {
        try {

            let listofFiles = ['code.php', 'fileName.json', 'hello_world.ts', 'hello_world.c', 'linked_list.py']

            console.log(path.join(fileList, 'code.php'));
            let listofFilesPath = [
                path.join(fileList, 'code.php'),
                path.join(fileList, 'fileName.json'),
                path.join(fileList, 'hello_world.ts'),
                path.join(fileList, 'helloWorld.c'),
                path.join(fileList, 'linked_list.py')
            ];

            await rightMenu.fileSearchUpload(assistantName, listofFiles, listofFilesPath);

        } catch (error) {
            console.error('Error during assistant creation:', error);
            throw error; // Rethrow to indicate test failure
        }
    });

    test('TC: assistant builder- Next Five Files Upload and Verify', async () => {
        try {
            await header.selectAssistant(assistantName);
            let listofFiles = ['list.rb', 'Python_Data_Structures_Overview.pptx',
                'quickSort.js', 'README.md', 'technology_impact.pdf']

            console.log(path.join(fileList, 'code.php'));
            let listofFilesPath = [
                path.join(fileList, 'list.rb'),
                path.join(fileList, 'Python_Data_Structures_Overview.pptx'),
                path.join(fileList, 'quickSort.js'),
                path.join(fileList, 'README.md'),
                path.join(fileList, 'technology_impact.pdf')
            ];
            await rightMenu.fileSearchUpload(assistantName, listofFiles, listofFilesPath);
            

        } catch (error) {
            console.error('Error during assistant creation:', error);
            throw error; // Rethrow to indicate test failure
        }
    });
});