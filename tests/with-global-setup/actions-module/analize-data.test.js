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

import { test } from '@playwright/test';
import { LoginPage } from '../../../pages/login-page';
import { Assertions } from '../../../utils/assertions';
import { Header } from '../../../components/header';
import { Prompt } from '../../../components/prompt';
import { ChatWindow } from '../../../components/chat-window';
import { join } from 'path';
import { readFileSync } from 'fs';

const assistantsFilePath = join(__dirname, '../../../test-data/assistants.json');

const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe('Analize data @regression', () => {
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
    test.only(`TC-217-Analize data, using ${assistant}`, async () => {
    console.log('Running test for:', assistant);

    await header.selectAssistant(assistant); 
   
    await prompt.enterTextInTextarea('{"analysis": "positive", "confidence": 0.95} extract value of confidence');
    const searchText = '0.95';
    const actualText = await chatWindow.getContentFromChatResponse(assistant, searchText);
    assert.assertTrue(actualText.includes(searchText), `translation doesn't match for ${assistant}`);
    });
});

});