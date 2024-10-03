const { test, expect } = require('@playwright/test');

// Define a hook to run before each test
test.describe.skip('Page Interaction Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    // Setup: Navigate to the base URL
    await page.goto('/');
    console.log('Navigated to the page.');

    // Try clicking the "Sign in" button
    const signInButton = page.locator('[data-testid="openid"]');
    try {
      await signInButton.waitFor({ state: 'visible', timeout: 5000 });
      await signInButton.click();
      console.log('Clicked the "Sign in" button.');
    } catch (error) {
      console.log('Sign in button not found or could not be clicked:', error);
    }
  });


  // Define your test
  test('should interact with the page using existing context', async ({ page }) => {
    console.log('Running test');

    // Check if the button with role="combobox" is visible
    const comboboxButton = page.locator('button[role="combobox"]');
    await expect(comboboxButton).toBeVisible({ timeout: 10000 }); // Added timeout for visibility
    await comboboxButton.click();
    console.log('Clicked the combobox button.');

    // Focus on the input field
    const comboboxInput = page.locator('input[role="combobox"]');
    await comboboxInput.fill('SmartData');
    console.log('Entered text into the combobox input.');

    // Define the locator for the span element
    const spanLocator = page.locator('span', { hasText: 'SmartData' });
    await expect(spanLocator).toBeVisible({ timeout: 10000 }); // Added timeout for visibility
    console.log('Span element containing SmartData is visible.');
    await spanLocator.click();
    console.log('Clicked the span element containing SmartData.');

    // Wait for prompt textarea to be visible
    const promptTextarea = page.locator('#prompt-textarea');
    await expect(promptTextarea).toBeVisible({ timeout: 15000 });
    console.log('Prompt textarea is visible.');

    // Type into the textarea and press Enter
    await promptTextarea.fill('Hello!');
    await promptTextarea.press('Enter');
    console.log('Entered text into the textarea and pressed Enter.');

    // Define the element locator
    const elementLocator = page.locator('.mb-2.whitespace-pre-wrap');

    await page.waitForLoadState('networkidle');
    console.log('Network is idle.');

    // Ensure the element is visible
    await elementLocator.waitFor({ state: 'visible', timeout: 30000 });
    console.log('Element is visible.');

    // Assert that the element contains the expected text with a timeout
    await expect(elementLocator).toHaveText('Hello! How can I assist you today?', { timeout: 30000 });
    console.log('Verified the text in the element.');
  });
});