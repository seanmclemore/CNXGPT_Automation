import { test } from '@playwright/test';
import { PageFactory } from '../../../components/pageFactory';
import { Assertions } from '../../../utils/assertions';
import { resolve, join } from 'path';

let randomNum = Math.floor(Math.random() * 1000);
let assistantName = `automation-Search${randomNum}`;

async function fetchFilePath() {
    const testdataFolderPath = resolve(__dirname, '../../../test-data');
    return testdataFolderPath;
}

const filesToUploadGroup1 = [
    'code.php',
    'fileName.json',
    'hello_world.ts',
    'helloWorld.c',
    'linked_list.py'
];

const filesToUploadGroup2 = [
    'list.rb',
    'Python_Data_Structures_Overview.pptx',
    'quickSort.js',
    'README.md',
    'technology_impact.pdf'
];

const filesToUploadGroup3 = [
    'world.cpp',
    'vs-42.docx',
    'cucumber-report-html.html',
    'TracesPageObject.java',
    'hello_world.csv'
];

const filesToUploadGroup4 = [
    'scenario16.txt',
    'technology_overview.tex',
    'technology_styles.css'
];

const filesToUploadGroup5 = [
    'hello_world.csv',
    'hello_world.tar',
    'cucumber.xml',
    'hello_world.xlsx'
];

async function uploadAndVerifyFiles(groupFiles, assistantName, rightMenu, page) {
    const assert = new Assertions(page);
    const fileList = await fetchFilePath();

    for (const file of groupFiles) {
        const filePath = join(fileList, file);
        await rightMenu.fileSearchUpload(assistantName, [file], [filePath], rightMenu.fileUploadCodeInterpreterBtn);
        const errorMessage = await rightMenu.verifyUploadedFiles([file]);
        console.log("ERROR MESSAGES COUNT::"+ errorMessage.length);
        if (errorMessage.length > 0) {
        assert.softAssert(errorMessage);
        }
    }
    assert.checkErrors(); 
}

test.describe('TC: assistant builder code interpreter Upload @regression', () => {
    let page;
    let loginPage;
    let rightMenu;
    let factory;

    test.beforeEach(async ({ page: p }) => {
        page = p;
        factory = new PageFactory(page);
        loginPage = factory.createComponent('login');
        rightMenu = factory.createComponent('rightMenu');

        await loginPage.navigateToLogin();
        await loginPage.tryClickSignInButton();
        
        await rightMenu.createNewPrivateAssistant(assistantName, "test", "test", "CX", "Private");
    });

    test.afterEach(async () => {
        await page.waitForTimeout(3000);
        await rightMenu.clickDeleteButton(assistantName);
        console.log("Assistant deleted");
        await page.close();
    });

    test('TC: Code interpreter: Upload all files in Group 1', async () => {
        await uploadAndVerifyFiles(filesToUploadGroup1, assistantName, rightMenu, page);
    });

    test('TC: Code interpreter: Upload all files in Group 2', async () => {
        await uploadAndVerifyFiles(filesToUploadGroup2, assistantName, rightMenu, page);
    });

    test('TC: Code interpreter: Upload all files in Group 3', async () => {
        await uploadAndVerifyFiles(filesToUploadGroup3, assistantName, rightMenu, page);
    });

    test('TC: Code interpreter: Upload all files in Group 4', async () => {
        await uploadAndVerifyFiles(filesToUploadGroup4, assistantName, rightMenu, page);
    });

    test('TC: Code interpreter: Upload all files in Group 5', async () => {
        await uploadAndVerifyFiles(filesToUploadGroup5, assistantName, rightMenu, page);
    });
});