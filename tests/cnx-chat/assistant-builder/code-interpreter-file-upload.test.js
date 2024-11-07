import { test } from '@playwright/test';
import { PageFactory } from '../../../components/pageFactory';
import { AssertionsHelper } from '../../../utils/assertions-helper';

let randomNum = Math.floor(Math.random() * 1000);
let assistantName = `automation-CodeInterpreter${randomNum}`;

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

const filesToUploadSmokeTest = [
    'world.cpp',
    'vs-42.docx',
    'cucumber-report-html.html',
    'scenario16.txt',
    'technology_overview.tex',
    'technology_styles.css',
    'hello_world.csv',
    'hello_world.tar',
    'cucumber.xml',
    'hello_world.xlsx'
];

test.describe('TC: assistant builder code interpreter Upload', () => {
    test.use({ tags: ['@regression'] });
    let page;
    let loginPage;
    let rightMenu;
    let factory;
    let assertionsHelper;
    let uploadCodeInterpreterBtn;

    test.beforeEach(async ({ page: p }) => {
        page = p;
        factory = new PageFactory(page);
        loginPage = factory.createComponent('login');
        rightMenu = factory.createComponent('rightMenu');
        assertionsHelper = new AssertionsHelper(page);
        uploadCodeInterpreterBtn= rightMenu.fileUploadCodeInterpreterBtn;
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

    test('TC: Code interpreter: Upload all files in Group 1 @regression', async () => {
        await assertionsHelper.uploadAndVerifyFiles(filesToUploadGroup1, assistantName, uploadCodeInterpreterBtn);
    });

    test('TC: Code interpreter: Upload all files in Group 2 @regression', async () => {
        await assertionsHelper.uploadAndVerifyFiles(filesToUploadGroup2, assistantName, uploadCodeInterpreterBtn);
    });

    test('TC: Code interpreter: Upload all files in Group 3 @regression', async () => {
        await assertionsHelper.uploadAndVerifyFiles(filesToUploadGroup3, assistantName, uploadCodeInterpreterBtn);
    });

    test('TC: Code interpreter: Upload all files in Group 4 @regression', async () => {
        await assertionsHelper.uploadAndVerifyFiles(filesToUploadGroup4, assistantName, uploadCodeInterpreterBtn);
    });

    test('TC: Code interpreter: Upload all files in Group 5 @regression', async () => {
        await assertionsHelper.uploadAndVerifyFiles(filesToUploadGroup5, assistantName, uploadCodeInterpreterBtn);
    });

    test('TC: Code interpreter: Upload 10 files', async ({ page }) => {
        await assertionsHelper.uploadAndVerifyFiles(filesToUploadSmokeTest, assistantName, uploadCodeInterpreterBtn, page);
    }, {
        tags: ['smoke']
    });
});