/**
 * @module AnalizeData
 * 
 * This module tests the analize data functionalities of the application using various assistants.
 * 
 * The test suite includes:
 * 
 * 1. **Setup**: Initializes a session and page components before each test.
 * 
 * 2. **Test Cases Covered**:
 *    - **Analize data**: provides a json object and tries to extract data. - Test Case 217
 * 
 * @author Sean Mclemore
 */

const { test } = require('@playwright/test');
const { LoginPage } = require('../../../pages/login-page');
const { Assertions } = require('../../../utils/assertions');
const { Header } = require('../../../components/header');
const { Prompt } = require('../../../components/prompt');
const { ChatWindow } = require('../../../components/chat-window');
const path = require('path');
const fs = require('fs');

const assistantsFilePath = path.join(__dirname, '../../../test-data/assistants.json');

const assistantsData = JSON.parse(fs.readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe('Analize data', () => {
   let loginPage;
   let assert;
    let header;
    let prompt;
    let chatWindow;
    let page;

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

    test.afterEach(async () => {
        await page.close();
    });
   
    assistants.forEach(assistant => {
    test(`TC-217-Analize data, using ${assistant}`, async () => {
    console.log('Running test for:', assistant);

    await header.selectAssistant(assistant); 
   
    await prompt.enterTextInTextarea('{"analysis": "positive", "confidence": 0.95} extract value of confidence');
    const searchText = '0.95';
    const actualText = await chatWindow.getContentFromChatResponse(assistant, searchText);
    assert.assertTrue(actualText.includes(searchText), `translation doesn't match for ${assistant}`);
    });
});

});