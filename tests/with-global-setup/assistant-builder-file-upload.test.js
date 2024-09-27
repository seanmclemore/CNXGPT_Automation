// @ts-check
const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/login-page');
const { RightSideMenu } = require('../../components/right-side-menu');
const { Header } = require('../../components/header');
const { Prompt } = require('../../components/prompt');
const { Assertions } = require('../../utils/assertions');
const path = require('path');
const fs = require('fs');
const { TIMEOUT } = require('dns');


// Load the assistants from the JSON file
const fileNamesPath = path.join(__dirname, '../../testData/fileName.json');
const fileNamesPath1 = path.join(__dirname, '../../testData/fileName1.json');
const fileNamesData = JSON.parse(fs.readFileSync(fileNamesPath).toString());
const fileNames = fileNamesData.fileName;
const fileNamesData1 = JSON.parse(fs.readFileSync(fileNamesPath1).toString());
const fileNames1 = fileNamesData1.fileName;

test.describe('Create a private assistant and test file upload functionality', () => {
  let loginPage;
  let page;
  let rightMenu;
  let filePath;
  let randomNum;
  let assistantName;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    //console.log("Assistant name1: " + assistantName);
    console.log("File names: " + fileNames);
    loginPage = new LoginPage(page);
    rightMenu = new RightSideMenu(page);
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
    randomNum = Math.floor(Math.random() * 1000);
    assistantName = "automation" + randomNum;
    console.log('Assistant name: ' + assistantName);
    await rightMenu.goTocreateNewAssistantForm();
    await rightMenu.fillNewAssistantForm(assistantName, assistantName, assistantName);
    await rightMenu.selectCategory("CX");
    await rightMenu.selectSharedWith("Private");
    await rightMenu.createBtn.click();
    await expect(page.getByRole('alert')).toContainText('Successfully created ' + assistantName,{timeout:10000});
    await page.waitForTimeout(4000);
  });

  test('Upload files under code interpreter to the newly created assistant-1', async () => {
    console.log('Running test: ' + test.info().title);
    console.log("Assistant name1: " + assistantName);   
    for (const fileName of fileNames) {
      filePath = path.resolve(__dirname, '../../testData/');
      filePath = filePath + "/" + fileName;
      console.log('File path: ' + filePath);
      await page.waitForTimeout(2000);
      await rightMenu.uploadFileUnderCodeInterpreter(filePath);
      console.log('File uploaded successfully');
      console.log('Click on save button');
      await page.getByRole('button', { name: 'Save', exact: true }).click();
      await expect(page.getByRole('alert')).toContainText('Successfully updated ' + assistantName,{timeout:10000});
      console.log('Test run completed');
    }
  });

  test(`Upload file to the newly created assistant-2`, async () => {
    await page.waitForTimeout(4000);
    console.log('Running test: ' + test.info().title);
    console.log("Assistant name2: " + assistantName);
    //const value = await page.locator('#name').inputValue(); 
    // if(value!=assistantName){
    //   await page.reload();
    //   await rightMenu.searchAndSelectAssistant(assistantName);
    // }
    for (const fileName of fileNames1) {
      filePath = path.resolve(__dirname, '../../testData/');
      filePath = filePath + "/" + fileName;
      console.log('File path: ' + filePath);
      await page.waitForTimeout(2000);
      await rightMenu.uploadFileUnderCodeInterpreter(filePath);
      console.log('File uploaded successfully');
      console.log('Click on save button');
      await page.getByRole('button', { name: 'Save', exact: true }).click();
      await expect(page.getByRole('alert')).toContainText('Successfully updated ' + assistantName,{timeout:10000});
      //page.getByRole('alert').waitFor({ state:'hidden'});
      console.log('Test run completed');
    }
  });


  test.afterEach(async () => {
    //await page.close();
    await page.waitForTimeout(2000);
    await rightMenu.clickDeleteButton(assistantName);
    console.log("Assistant deleted");
  });



});
