/**
 * @module AnalizeData
 * 
 * This module tests the translation functionalities of the application using various assistants.
 * 
 * The test suite includes:
 * 
 * 1. **Setup**: Initializes a session and page components before each test.
 * 
 * 2. **Test Cases Covered**:
 *    - **Basic Translation**: Verifies the translation of "Hello world" to Spanish. - Test Case 186
 *    - **Idiomatic Expressions**: Tests the translation of "kick the bucket" for idiomatic meaning. - Test Case 188
 *    - **Multiple Languages**: Checks the translation of "Good morning" into Japanese, Russian, and Arabic. - Test Case 189
 *    - Test Case 187 and Test Case 189 are coverd by the previous scenarios
 * 
 * 3. **Teardown**: Cleans up the session after each test.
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

test.describe('Translate content', () => {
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
    const searchText = /is 0.95/i;
    const actualText = await chatWindow.getTranslationContentFromChatResponse(assistant, searchText);
    assert.assertTrue(actualText.includes(searchText), `translation doesn't match for ${assistant}`);
    });
});


});