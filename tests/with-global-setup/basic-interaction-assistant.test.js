const { test,expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/login-page');
const { Header } = require('../../components/header');
const { Prompt } = require('../../components/prompt');
const { Assertions } = require('../../utils/assertions');
const path = require('path');
const fs = require('fs');
const { ChatWindow } = require('../../components/chat-window');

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
  let chatWindow;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    loginPage = new LoginPage(page);
    header = new Header(page); 
    prompt = new Prompt(page); 
    assert = new Assertions(page); 
    chatWindow = new ChatWindow(page);
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  assistants.forEach(assistant => {
    test(`should interact with the page using assistant ${assistant}`, async () => {
      console.log('Running test');

      await header.selectAssistant('SmartData');

      await prompt.enterTextInTextarea('Hello!');
      await assert.assertElementContainsText(prompt.responseLocator, 'Hello! How can I assist you today?');
    });
  });

assistants.forEach(assistant => {
  test(`Check user is able to copy chat responce content using copy button ${assistant}`, async () => {
    console.log('Running test');
    await header.selectAssistant('SmartData');
    await prompt.enterTextInTextarea('Hello!');
    const actualContent = await chatWindow.getAnyContentFromChatResponse('SmartData');
    const searchText = /Hello\! How can I assist you today/i;
    await assert.assertMatchesRegex(actualContent,searchText,"Search text doesn't match for smartData assistant");
    console.log("Click on copy to clipboard button");
    await page.getByRole('button', { name: 'Copy to clipboard' }).nth(1).click();
    const val = await page.evaluate(() => navigator.clipboard.readText());
    console.log("Clipboard content: " + val);
    expect(val).toBeTruthy();
  });

});

  test.afterEach(async () => {
    await page.close();
  });

});