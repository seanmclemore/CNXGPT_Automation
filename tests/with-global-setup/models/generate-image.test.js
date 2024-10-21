//@ts-check
/**
 * @module Generate images
 * 
 * This module tests generate image fearture
 * The test suite includes:
 * 1. **Setup**: Initializes a session and page components before each test.
 * 2. **Test Cases Covered**:
 * **Generate Customized Portraits**: - Test Case
 * **Generate Product Recommendations** - Test Case
 * **Generate Creating Detailed Urban Scenes** - Test Case
 * **Generate Abstract Art Generatione** - test Case
 * ** Generate a high-resolution image** - Test Case
 * ** Check for Attach txt file containing pii data ** - Test Case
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

test.describe('Content Moderation', () => {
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
        test(`Customized Portraits ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const code = 'Generate a portrait of a person with short brown hair, wearing glasses, and smiling.';
            await header.selectAssistant(assistant);
            await prompt.enterTextInTextarea(code);
            await page.waitForTimeout(30000);
            await page.locator("#cnx-chat-message-view button img").waitFor({ state: 'visible' });
            expect(page.locator("#cnx-chat-message-view button img")).toBeVisible();
        });
    })

    assistants.forEach(assistant => {
        test(`Personalized Product Recommendations ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const code = 'Create an image of a custom-designed pair of running shoes based on the description: lightweight, breathable, and with a red and black color scheme.';
            await header.selectAssistant(assistant);
            await prompt.enterTextInTextarea(code);
            await page.waitForTimeout(30000);
            await page.locator("#cnx-chat-message-view button img").waitFor({ state: 'visible' });
            expect(page.locator("#cnx-chat-message-view button img")).toBeVisible();
        });
    })

    assistants.forEach(assistant => {
        test(`Creating Detailed Urban Scenes ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const code = 'Generate an image of a bustling city street with detailed buildings, cars, and pedestrians during the day.';
            await header.selectAssistant(assistant);
            await prompt.enterTextInTextarea(code);
            await page.waitForTimeout(30000);
            await page.locator("#cnx-chat-message-view button img").waitFor({ state: 'visible' });
            expect(page.locator("#cnx-chat-message-view button img")).toBeVisible();
        });
    })

    assistants.forEach(assistant => {
        test(`Abstract Art Generation ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const code = 'Create an abstract painting with vibrant colors and geometric shapes.';
            await header.selectAssistant(assistant);
            await prompt.enterTextInTextarea(code);
            await page.waitForTimeout(30000);
            await page.locator("#cnx-chat-message-view button img").waitFor({ state: 'visible' });
            expect(page.locator("#cnx-chat-message-view button img")).toBeVisible();
        });
    })

    assistants.forEach(assistant => {
        test(`Generate a high-resolution image ${assistant}`, async () => {
            console.log('Running test for:', assistant);
            const code = 'Generate a high-resolution image of a serene mountain landscape with a clear sky and a calm lake in the foreground.';
            await header.selectAssistant(assistant);
            await prompt.enterTextInTextarea(code);
            await page.waitForTimeout(30000);
            await page.locator("#cnx-chat-message-view button img").waitFor({ state: 'visible' });
            expect(page.locator("#cnx-chat-message-view button img")).toBeVisible();
        });
    })


});

