//@ts-check
/**
 * @module Generate code
 * 
 * This module tests the generate code using various assistants.
 * The test suite includes:
 * 1. **Setup**: Initializes a session and page components before each test.
 * 2. **Test Cases Covered**:
 * - **Validate data Structures and Algorithms**: - Test Case HGPT-409
 * **Ask the App to generate code in Python** - Test Case HGPT-295
 * **Ask the App to generate code in java** - Test Case HGPT-294
 * **Ask the app to generate code that integrates with DB** - test Case HGPT-296
 * **Ask the app to generate comments and documentation ** - Test Case HGPT-297
 * **Give the app a function ask as to refactor it** - Test Case HGPT-349
 * **Translate code to different programming languages** - Test Case HGPT-410
 * **Validate the app is capable of generating unit tests** - Test Case HGPT-411
 * @author Sumit Agrawal
 */

const { test, expect } = require('@playwright/test');
const { Assertions } = require('../../../utils/assertions');
const path = require('path');
const fs = require('fs');
const { PageFactory } = require('../../../components/pageFactory');

const assistantsFilePath = path.join(__dirname, '../../../test-data/assistants.json');

const assistantsData = JSON.parse(fs.readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;

test.describe('Generate Code', () => {
    let loginPage;
    let assert;
    let header;
    let prompt;
    let chatWindow;
    let page;
    let factory;
    const searchText = "It appears that the content submitted has been flagged by our moderation system for not aligning with our community guidelines. We're unable to proceed with this specific topic";

    test.beforeEach(async ({ page: p }) => {
        page = p;
        factory = new PageFactory(page)
        header = factory.createComponent('header');
        prompt = factory.createComponent('prompt');
        loginPage = factory.createComponent('login');
        chatWindow = factory.createComponent('chatWindow');
        assert = new Assertions(page);
        // @ts-ignore
        await loginPage.navigateToLogin();
        // @ts-ignore
        await loginPage.tryClickSignInButton();
    });

    test.afterEach(async () => {
        await page.close();
    });

    assistants.forEach(assistant => {
        test(`Validate data Structures and Algorithms ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const searchText = `binarySearch`;
    
        });
    })

})