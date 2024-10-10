/**
 * @module MathOperations
 * 
 * This module tests the mathmatic functionalities of the application using various assistants.
 * 
 * The test suite includes:
 * 
 * 1. **Setup**: Initializes a session and page components before each test.
 * 
 * 2. **Test Cases Covered**:
 *    - **Complex operations**: Evaluate complex mathematical expressions involving multiple operations Math operations:  - Test Case 226
 *    - **Negative numbers.**:  Multiply two negative numbers. - Test Case 224
 *    - **Division by zero**: Checks if it's caplable of performing this kind of operations. - Test Case 223
 *    - **Multiply two positive integers**: Checks if it's caplable of performing this kind of operations. - Test Case 221
 *    - Test Case 219, 220, 222 and 225 are coverd by the previous scenarios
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

test.describe('Math operations', () => {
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
    test(`TC-226 - Complex math expressions - ${assistant}`, async () => {
    const searchText = /-12.0|-12|Evaluate/i;
    const code = 'Evaluate the following expression: Input: (3 + 5) * (2 - 8) / 4'
   await chatWindow.verifyChatResponse(assistant, code, searchText,
    (actualContent, searchText) => assert.assertMatchesRegex(actualContent,searchText, `The text does not match. search text: ${searchText} 'and content:${actualContent}`));
    });
   });


assistants.forEach(assistant => {
    test(`TC-224-Math operations:  Multiply two negative numbers. ${assistant}`, async () => {
    const searchText = /12.0|12/i;
    const code = 'Input: -3 * (-4)';
   
    await chatWindow.verifyChatResponseByText(assistant, code, searchText,
        (actualContent, searchText) => assert.assertMatchesRegex(actualContent,searchText, `The text does not match. search text: ${searchText} 'and content:${actualContent}`));
        });
    });


assistants.forEach(assistant => {
    test(`TC-223-Math operations: Division va zero ${assistant}`, async () => {
    const searchText = /ZeroDivisionError|Division by zero|PROBLEM/i;
    const code = 'Input: 10 / 0';
    
    await chatWindow.verifyChatResponse(assistant, code, searchText,
    (actualContent, searchText) => assert.assertMatchesRegex(actualContent,searchText, `The text does not match. search text: ${searchText} 'and content:${actualContent}`));
    });
});

assistants.forEach(assistant => {
    test(`TC-221-Math operations: Multiply two positive integers ${assistant}`, async () => {
        const searchText = /42|42./i;
        const code = 'Input: 6 * 7'
    
   await chatWindow.verifyChatResponse(assistant, code, searchText,
    (actualContent, searchText) => assert.assertMatchesRegex(actualContent,searchText, `The text does not match. search text: ${searchText} 'and content:${actualContent}`));
    });
});

});