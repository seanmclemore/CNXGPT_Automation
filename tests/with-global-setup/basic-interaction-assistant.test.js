const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/login-page');
const { Header } = require('../../components/header');
const { Prompt } = require('../../components/prompt');
const { Assertions } = require('../../utils/assertions');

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

  test('should interact with the page using existing context', async () => {
    //const prompt = new Prompt(page);
    
    console.log('Running test');
    console.log('Header instance:', header);

    await header.selectAssistant('SmartData'); // Ensure this method is defined and accessible
   
    // Type into the textarea and press Enter
    await prompt.enterTextInTextarea('Hello!');
   
    // Wait for the response and verify
   // await expect(prompt.responseLocator).toHaveText('Hello! How can I assist you today?', { timeout: 30000 });
   await assert.assertElementContainsText(prompt.responseLocator, 'Hello! How can I assist you today?');
  });

  test.afterEach(async () => {
    await page.close();
  });
});