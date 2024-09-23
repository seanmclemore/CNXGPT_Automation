const { test,expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/login-page');
const { Header } = require('../../components/header');
const { Prompt } = require('../../components/prompt');
const { Assertions } = require('../../utils/assertions');
const path = require('path');

test.describe('Page Interaction Tests', () => {
  let loginPage;
  let header;
  let page;
  let prompt;
  let assert;
  const filePath = path.resolve(__dirname, '../../testData/helloWorld.c');
  let randomNum = Math.floor(Math.random() * 1000);
  let assistantName = "testsumit" + randomNum;

  test.beforeEach(async ({ page: p }) => {
    page = p;
   // assistantName = "testsumit" + randomNum;
    //assistantName = "testsumit126";
    console.log("Assistant name: " + assistantName);
    loginPage = new LoginPage(page);
    header = new Header(page); 
    prompt = new Prompt(page); 
    assert = new Assertions(page); 
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();

  });

  test('Create private assistant using assistant builder', async () => {
      console.log('Running test');
      await page.getByRole('button', { name: 'Assistant Builder' }).click();
      await page.getByRole('button', { name: 'Create Assistant' }).click();
      await page.getByLabel('Create Assistant').getByText('Create Assistant').click();

      await page.getByPlaceholder('Name your assistant (i.e.').fill(assistantName);

      await page.getByPlaceholder('Describe concisely what your').fill(assistantName);
      await page.getByPlaceholder('Describe concisely what your').press('Tab');

      await page.getByPlaceholder('Provide your assistant with').fill(assistantName);

      await page.getByTestId('select-dropdown-button').nth(1).click();
      await page.getByRole('option', { name: 'CX' }).click();
      await page.getByTestId('select-dropdown-button').nth(1).press('Tab');

      await page.getByTestId('select-dropdown-button').nth(2).click();
      await page.getByText('Private').click();
      await page.getByTestId('select-dropdown-button').nth(2).press('Tab');

      // await page.getByTestId('multi-select-dropdown-button').click();
      // await page.getByRole('option', { name: 'CX' }).click();

      await page.getByRole('button', { name: 'Create', exact: true }).click();

      await expect(page.getByRole('alert')).toContainText('Successfully created ' + assistantName);
  });

  test('Upload file to the newly created assistant', async () => {
    console.log('Running test');
    await page.getByRole('button', { name: 'Assistant Builder' }).click();

    await page.getByRole('button', { name: 'Create Assistant' }).click();

    await page.getByPlaceholder('Search assistants by name').fill(assistantName);
    await page.getByLabel('Create Assistant').getByText('Create Assistant').click();

    await page.locator('span', { hasText: assistantName }).nth(1).click();
    await page.locator('button input').first().setInputFiles(filePath);
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('Successfully updated ' + assistantName);
});

  test.afterEach(async () => {
    await page.close();
  });
});