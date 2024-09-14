const { test, expect } = require('@playwright/test');
import { LoginPage } from '../../page-objects/login-page';
import { Header } from '../../page-objects/header';
import { Prompt } from '../../page-objects/prompt';

// Define a hook to run before each test
test.describe('Page Interaction Tests', () => {
  let loginPage;
  
  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  // Define your test
  test('should interact with the page using existing context', async ({ page }) => {
    const header = new Header(page);
    const prompt = new Prompt(page);

    console.log('Running test');

    // Open the combobox and enter text
    await header.openCombobox();
    console.log('Clicked the combobox button.');

    await header.enterTextInCombobox('SmartData');
    console.log('Entered text into the combobox input.');

    // Click the span element with the specific text
    await header.selectAssistant('SmartData');
    console.log('Clicked the span element containing SmartData.');

    // Type into the textarea and press Enter
    await prompt.enterTextInTextarea('Hello!');
    console.log('Entered text into the textarea and pressed Enter.');

    // Wait for the response and verify
    await prompt.waitForResponseAndVerify('Hello! How can I assist you today?');
    console.log('Verified the text in the element.');

  });
});