// @ts-check
const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/login-page');
const { RightSideMenu } = require('../../components/right-side-menu');
const { Header } = require('../../components/header');
const { Prompt } = require('../../components/prompt');
const { Assertions } = require('../../utils/assertions');
const path = require('path');
const fs = require('fs');


// Load the assistants from the JSON file
const fileNamesPath = path.join(__dirname, '../../testData/fileName.json');
const fileNamesData = JSON.parse(fs.readFileSync(fileNamesPath).toString());
const fileNames = fileNamesData.fileName;

test.describe('Create a private assistant and test file upload functionality', () => {
  let loginPage;
  let header;
  let page;
  let prompt;
  let assert;
  let rightMenu;
  let filePath;
  let randomNum = Math.floor(Math.random() * 1000);
 // let assistantName = "automation" + randomNum;
  let assistantName = "testing1";

  test.beforeEach(async ({ page: p }) => {
    page = p;
    console.log("Assistant name: " + assistantName);
    console.log("File names: " + fileNames);
    loginPage = new LoginPage(page);
    header = new Header(page);
    prompt = new Prompt(page);
    assert = new Assertions(page);
    rightMenu = new RightSideMenu(page);
    filePath = path.resolve(__dirname, '../../testData/');
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });


  test('Create a new private assistant using assistant builder', async () => {
    console.log('Running test: ' + test.info().title);

    await rightMenu.goTocreateNewAssistantForm();

    await rightMenu.fillNewAssistantForm(assistantName, assistantName, assistantName);

    await rightMenu.selectCategory("CX");

    await rightMenu.selectSharedWith("Private");

    await rightMenu.createBtn.click();

    await expect(page.getByRole('alert')).toContainText('Successfully created ' + assistantName);

    console.log('Test run completed');
  });



  /*
 TODO: Will be enhancing this test to check file upload for different file types
  */
 fileNames.forEach(name => {
  test(`Upload file to the newly created assistant ${name}`, async () => {
    console.log('Running test: ' + test.info().title);
    filePath = filePath + "/" + name;
    console.log('File path: ' + filePath);
    await rightMenu.searchAndSelectAssistant('automation695');
    console.log('Selected assistant: ' + "automation695");

    await rightMenu.uploadFileUnderCodeInterpreter(filePath);
    console.log('File uploaded successfully');

    console.log('Click on save button');
    await page.getByRole('button', { name: 'Save', exact: true }).click();

    await expect(page.getByRole('alert')).toContainText('Successfully updated ' + 'automation695');
    console.log('Test run completed');
  });
});

  test.afterEach(async () => {
    await page.close();
  });

  //"context" and "page" fixtures are not supported in "beforeAll" and "afterAll" since they are created on a per-test basis.
  //so creating seperate test for deleting assistant after file uplaod test
  test.only('Delete assistant', async () => {
    console.log('Running test: ' + test.info().title);
    await rightMenu.searchAndSelectAssistant(assistantName);
    await rightMenu.clickDeleteButton(assistantName);
    console.log("Assistant deleted");
  });

});
