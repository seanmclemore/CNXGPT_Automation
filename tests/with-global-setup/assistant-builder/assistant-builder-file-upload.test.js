// @ts-check
const { test, expect } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
const{PageFactory} = require('../../../components/pageFactory');
const { Assertions } = require('../../../utils/assertions');


const fileNamesPath = path.join(__dirname, '../../../test-data/fileName.json');
const fileNamesPathFirstGroup = path.join(__dirname, '../../../test-data/fileName1.json');
const fileNamesData = JSON.parse(fs.readFileSync(fileNamesPath).toString());
const fileNames = fileNamesData.fileName;
const fileNamesDataFirstGroup = JSON.parse(fs.readFileSync(fileNamesPathFirstGroup).toString());
const fileNames1 = fileNamesDataFirstGroup.fileName;

test.describe('Create a private assistant and test file upload functionality @smoke', () => {
  test.setTimeout(3 * 60 * 1000);
  let loginPage;
  let page;
  let rightMenu;
  let filePath;
  let randomNum;
  let assistantName;
  let assert;
  let factory;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    console.log("File names: " + fileNames);
    factory = new PageFactory(page)
    loginPage = factory.createComponent('login');
    rightMenu = factory.createComponent('rightMenu');
    assert = new Assertions(page);
    // @ts-ignore
    await loginPage.navigateToLogin();
    // @ts-ignore
    await loginPage.tryClickSignInButton();
    randomNum = Math.floor(Math.random() * 1000);
    assistantName = "automation" + randomNum;
    console.log('Assistant name: ' + assistantName);
    await page.waitForTimeout(1000);

    //Added check if rigt sidebar is closed, then open it first
    const openSidebarBtn = page.locator('div.transition-transform button[data-state="closed"]').nth(1);
    const openSidebarBtnVisible = await openSidebarBtn.isVisible({ timeout: 5000 }).catch(() => false);
    if (openSidebarBtnVisible) {
      await openSidebarBtn.click();
    }

    // @ts-ignore
    await rightMenu.createNewPrivateAssistant(assistantName, assistantName, assistantName, "CX", "Private");
    await page.waitForLoadState('domcontentloaded');
    // @ts-ignore
    await assert.assertElementContainsText(page.getByRole('alert'), 'Successfully created ' + assistantName);
    await page.waitForTimeout(2000);
  });

  test('Upload files under code interpreter to the newly created assistant-1', async () => {
    await page.waitForTimeout(4000);
    console.log('Running test: ' + test.info().title);
    console.log("Assistant name1: " + assistantName);
    await verifyFileUpload(fileNames);
    console.log('Test run completed');
  });

  test(`Upload file to the newly created assistant-2`, async () => {
    await page.waitForTimeout(4000);
    console.log('Running test: ' + test.info().title);
    console.log("Assistant name2: " + assistantName);
    await verifyFileUpload(fileNames1);
    console.log('Test run completed');
  });

  test('Delete Uploaded file from the assistant and save it', async () => {
    await page.waitForTimeout(3000);
    console.log('Running test: ' + test.info().title);
    console.log("Assistant name3: " + assistantName);

    filePath = path.resolve(__dirname, '../../../test-data/');
    filePath = filePath + "/" + "code.php";
    console.log('File path: ' + filePath);

    await rightMenu.uploadFileUnderCodeInterpreter(filePath);
    console.log('File uploaded successfully');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await assert.assertElementContainsText(page.getByRole('alert'), 'Successfully updated ' + assistantName);
    console.log('Assistant updated Successfully');

    await rightMenu.deleteUploadedFile();

    console.log('Click on Save button');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    console.log('File deleteed Successfully');

    console.log('Verify file count is 0');
    expect(await rightMenu.checkFileCount()).toBe(0);

    console.log('Test run completed');
  });

  test.afterEach(async () => {
    await page.waitForTimeout(3000);
    await rightMenu.clickDeleteButton(assistantName);
    console.log("Assistant deleted");
    await page.close();
  });

  /**
   * This method will iterate through the filenames array and upload 
   * the file under private assistant and save it.Then it will verify file upload
   * successful message
   * @param {Array} fileNamesList 
   */
 async function verifyFileUpload(fileNamesList){
    for (const fileName of fileNamesList) {
      filePath = path.resolve(__dirname, '../../../test-data/');
      filePath = filePath + "/" + fileName;
      console.log('File path: ' + filePath);
      await page.waitForTimeout(2000);
      await rightMenu.uploadFileUnderCodeInterpreter(filePath);
      console.log('File uploaded successfully');
      console.log('Click on save button');
      await page.getByRole('button', { name: 'Save', exact: true }).click();
      await assert.assertElementContainsText(page.getByRole('alert'), 'Successfully updated ' + assistantName);
    }
  }

});