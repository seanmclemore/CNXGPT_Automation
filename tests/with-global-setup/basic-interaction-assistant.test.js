const { test } = require('@playwright/test');
const { LoginPage } = require('../../pages/login-page');
const { Header } = require('../../components/header');
const { Prompt } = require('../../components/prompt');
const { Assertions } = require('../../utils/assertions');
const path = require('path');
const fs = require('fs');

// Load the assistants from the JSON file
const assistantsFilePath = path.join(__dirname, '../../test-data/assistants.json');

const assistantsData = JSON.parse(fs.readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe('Page Interaction Tests', () => {
  let loginPage;
  let header;
  let page;
  let prompt;
  let assert;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    loginPage = new LoginPage(page);
    header = new Header(page); 
    prompt = new Prompt(page); 
    assert = new Assertions(page); 
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  assistants.forEach(assistant => {
    test(`should interact with the page using assustant ${assistant}`, async () => {
    console.log('Running test');

    await header.selectAssistant('SmartData'); 
   
    await prompt.enterTextInTextarea('Hello!');
   await assert.assertElementContainsText(prompt.responseLocator, 'Hello! How can I assist you today?');
  });

});

  test.afterEach(async () => {
    await page.close();
  });
});