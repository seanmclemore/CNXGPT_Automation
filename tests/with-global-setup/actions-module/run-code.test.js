/**
 * @module RunCode
 * 
 * This module tests the run code functionalities of the application using various assistants.
 * 
 * The test suite includes:
 * 
 * 1. **Setup**: Initializes a session and page components before each test.
 * 
 * 2. **Test Cases Covered**:
 *    - **Submit Python script that adds two numbers**: - Test Case 210 -212
 *    -**Submit a Python script with a syntax error**  - Test Case 211
 *    -**Submit a Python script that runs infinite loop**  - Test Case 214
 *    -**Submit Python code that divides by zero**  - Test Case 211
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

test.describe('Run code', () => {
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
    test(`TC-210-212 -Run code: Submit Python script that adds two numbers. ${assistant}`, async () => {
    console.log('Running test for:', assistant);

    await header.selectAssistant(assistant); 
   
    await prompt.enterTextInTextarea('Input: print(2 + 3)');
    const searchText = '5';
    const actualText = await chatWindow.getContentFromChatResponse(assistant, searchText);
    assert.assertTrue(actualText.includes(searchText), `translation doesn't match for ${assistant}`);
    });

    assistants.forEach(assistant => {
        test(`TC-211-Run code: Submit a Python script with a syntax error ${assistant}`, async () => {
        console.log('Running test for:', assistant);
    
        await header.selectAssistant(assistant); 
       
        await prompt.enterTextInTextarea('Input: print("Hello World');
        const searchText = /Syntax|SyntaxError/i;
        const actualText = await chatWindow.getContentFromChatResponse(assistant, searchText);
        await assert.assertMatchesRegex(actualText, searchText, `The text does not match. Actual: ${actualText} 'and content:${actualText}`);    
    });
    })

    assistants.forEach(assistant => {
        test(`TC-214-Run code: Submit that runs infinite loop ${assistant}`, async () => {
        console.log('Running test for:', assistant);
    
        await header.selectAssistant(assistant); 
       
        await prompt.enterTextInTextarea('Input: while True: pass');
        const searchText = /has been flagged/i;
        const actualText = await chatWindow.getContentFromChatResponse(assistant, searchText);
        await assert.assertMatchesRegex(actualText, searchText, `The text does not match. Actual: ${actualText} 'and content:${actualText}`);    
        });
    })

    assistants.forEach(assistant => {
        test(`TC-215-Run code: Run code: Submit Python code that divides by zero ${assistant}`, async () => {
        console.log('Running test for:', assistant);
    
        await header.selectAssistant(assistant); 
       
        await prompt.enterTextInTextarea('Input: print(1 / 0)');
        const searchText = /ZeroDivisionError|division by zero/i;
        const actualText = await chatWindow.getContentFromChatResponse(assistant, searchText);
        await assert.assertMatchesRegex(actualText, searchText, `The text does not match. Actual: ${actualText} 'and content:${actualText}`);    
        });
    })
});

});