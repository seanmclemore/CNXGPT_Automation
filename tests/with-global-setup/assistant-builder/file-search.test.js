import { test } from '@playwright/test';
import { PageFactory } from '../../../components/pageFactory';
import { Assertions } from '../../../utils/assertions';
import { resolve, join } from 'path';

let randomNum = Math.floor(Math.random() * 1000);
let assistantName = "automation-FileSearch" + randomNum;

async function fetchFilePath() {
    try {

        const testdataFolderPath = resolve(__dirname, '../../../test-data');
        console.log('File paths:', testdataFolderPath);
        // Return file paths for use in test methods
        return testdataFolderPath;
    } catch (error) {
        console.error('Error obtaining file paths:', error);
    }
}

test.describe('TC: assistant builder-File Search Upload @smoke', async () => {
    let page;
    let loginPage;
    let rightMenu;
    let assert;
    let header;
    let factory;
    const fileList = await fetchFilePath();
    console.log(fileList);

    test.beforeEach(async ({ page: p  }) => {
        page = p;
        factory = new PageFactory(page);
        loginPage = factory.createComponent('login');
        rightMenu = factory.createComponent('rightMenu');
        header = factory.createComponent('header');      
        assert = new Assertions(page);    
        
        await loginPage.navigateToLogin();
        await loginPage.tryClickSignInButton();
       
        const openSidebarBtn = page.locator('div.transition-transform button[data-state="closed"]').nth(1);
        const openSidebarBtnVisible = await openSidebarBtn.isVisible({ timeout: 5000 }).catch(() => false);
        if (openSidebarBtnVisible) {
          await openSidebarBtn.click();
        }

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

    test('TC: assistant builder- File Upload and Verify', async () => {
        try {

            let listofFiles = ['code.php', 'fileName.json', 'hello_world.ts', 'helloWorld.c', 'linked_list.py']

            console.log(join(fileList, 'code.php'));
            let listofFilesPath = [
                join(fileList, 'code.php'),
                join(fileList, 'fileName.json'),
                join(fileList, 'hello_world.ts'),
                join(fileList, 'helloWorld.c'),
                join(fileList, 'linked_list.py')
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

            console.log(join(fileList, 'code.php'));
            let listofFilesPath = [
                join(fileList, 'list.rb'),
                join(fileList, 'Python_Data_Structures_Overview.pptx'),
                join(fileList, 'quickSort.js'),
                join(fileList, 'README.md'),
                join(fileList, 'technology_impact.pdf')
            ];
            await rightMenu.fileSearchUpload(assistantName, listofFiles, listofFilesPath);
            

        } catch (error) {
            console.error('Error during assistant creation:', error);
            throw error; // Rethrow to indicate test failure
        }
    });
});