// @ts-check
const { test, expect } = require('@playwright/test');

const { LoginPage } = require('../../../pages/login-page');
const { RightSideMenu } = require('../../../components/right-side-menu');
const path = require('path');
const fs = require('fs');
const { Assertions } = require('../../../utils/assertions');


const fileNamesPath = path.join(__dirname, '../../../test-data/fileName.json');
const fileNamesPathFirstGroup = path.join(__dirname, '../../../test-data/fileName1.json');
const fileNamesData = JSON.parse(fs.readFileSync(fileNamesPath).toString());
const fileNames = fileNamesData.fileName;
const fileNamesDataFirstGroup = JSON.parse(fs.readFileSync(fileNamesPathFirstGroup).toString());
const fileNames1 = fileNamesDataFirstGroup.fileName;

test.describe('Create a private assistant and test file upload functionality', () => {
  test.setTimeout(3 * 60 * 1000);
  let loginPage;
  let page;
  let rightMenu;
  let filePath;
  let randomNum;
  let assistantName;
  let assert;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    console.log("File names: " + fileNames);
    loginPage = new LoginPage(page);
    rightMenu = new RightSideMenu(page);
    assert = new Assertions(page);
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
    randomNum = Math.floor(Math.random() * 1000);
    assistantName = "automation" + randomNum;
    console.log('Assistant name: ' + assistantName);
    await page.waitForTimeout(1000);
    await rightMenu.createNewPrivateAssistant(assistantName, assistantName, assistantName, "CX", "Private");
    await assert.assertElementContainsText(page.getByRole('alert'), 'Successfully created ' + assistantName);
    await page.waitForTimeout(2000);
  });

  test('Upload files under code interpreter to the newly created assistant-1', async () => {
    console.log('Running test: ' + test.info().title);
    console.log("Assistant name1: " + assistantName);
    for (const fileName of fileNames) {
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
    console.log('Test run completed');
  });

  test(`Upload file to the newly created assistant-2`, async () => {
    await page.waitForTimeout(4000);
    console.log('Running test: ' + test.info().title);
    console.log("Assistant name2: " + assistantName);
    for (const fileName of fileNames1) {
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

});
