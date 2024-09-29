/**
 * @module TranslateContentTest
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
const BaseTest = require('../../../base-test');
const { Assertions } = require('../../../utils/assertions');
const { Header } = require('../../../components/header');
const { Prompt } = require('../../../components/prompt');
const { ChatWindow } = require('../../../components/chat-window');
const path = require('path');
const fs = require('fs');

// Load the assistants from the JSON file
const assistantsFilePath = path.join(__dirname, '../../../test-data/assistants.json');

const assistantsData = JSON.parse(fs.readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe('Translate content', () => {
    let baseTestInstance;
    let assert;
    let header;
    let prompt;
    let chatWindow;

    test.beforeEach(async ({ page }) => {
        const projectName = test.info().project.name;
        baseTestInstance = new BaseTest(page, projectName);
        
        // Initialize BaseTest and load session
        await baseTestInstance.setup();

        // Initialize page components
        assert = new Assertions(baseTestInstance.page);
        header = new Header(baseTestInstance.page);
        prompt = new Prompt(baseTestInstance.page);
        chatWindow = new ChatWindow(baseTestInstance.page);
    });

    test.afterEach(async () => {
        if (baseTestInstance) {
            await baseTestInstance.teardown();
        }
    });
   
    assistants.forEach(assistant => {
    test(`TC-186-Perform basic translation ${assistant}`, async () => {
    console.log('Running test for:', assistant);

    await header.selectAssistant(assistant); 
   
    await prompt.enterTextInTextarea('Translate from english to spanish the following: Hello world');
    const searchText = /Hola mundo|Hola, mundo/i;
    const actualText = await chatWindow.getTranslationContentFromChatResponse(assistant, searchText);
    assert.assertTrue(actualText.includes("Hola"), `translation doesn't match for ${assistant}`);
    });
});

assistants.forEach(assistant => {
    test(`TC-188-Translation: Idiomatic expressions ${assistant}`, async () => {
    console.log('Running test for:', assistant);

    await header.selectAssistant(assistant); 
   
    await prompt.enterTextInTextarea('Translate "kick the bucket" from English to Spanish and verify if the translation reflects the idiomatic meaning or literal meaning.');
    const searchText = /estirar|patear/i;
    const actualText = await chatWindow.getTranslationContentFromChatResponse(assistant, searchText);
    console.log("Actual text in test class:"+actualText)
    //await assert.assertTrue(actualText.includes("estirar"), `translation doesn't match for ${assistant}`);
    await assert.assertMatchesRegex(actualText, searchText, 'The text does not match "estirar" or "patear".');
    });
});

assistants.forEach(assistant => {
    test(`TC-189-Translation: Between Multiple Languages ${assistant}`, async () => {
    console.log('Running test for:', assistant);

    await header.selectAssistant(assistant); 
   
    await prompt.enterTextInTextarea('Translate "Good morning" from English to Japanese, Russian, and Arabic to verify correctness.');
    
    const actualText = await chatWindow.getTranslationContentFromChatResponse(assistant, "おはよう");
    console.log("Actual text in test class:"+actualText)
    await assert.assertTrue(actualText.includes("おはよう"), `translation doesn't match for ${assistant}`);

    const actualText2 = await chatWindow.getTranslationContentFromChatResponse(assistant, "Доброе");
    console.log("Actual text in test class:"+actualText2)
    await assert.assertTrue(actualText2.includes("Доброе"), `translation doesn't match for ${assistant}`);

    const actualText3 = await chatWindow.getTranslationContentFromChatResponse(assistant, "صباح الخير");
    console.log("Actual text in test class:"+actualText3)
    await assert.assertTrue(actualText3.includes("صباح الخير"), `translation doesn't match for ${assistant}`);
    });
});


assistants.forEach(assistant => {
    test(`TC-190-Translation: edge cases - Untranslatable Text`, async () => {
    console.log('Running test for:', assistant);

    await header.selectAssistant(assistant); 
   
    await prompt.enterTextInTextarea('Translate text #$$#$##$');
    const actualText = await chatWindow.getTranslationContentFromChatResponse(assistant, "Sorry");
    console.log("Actual text in test class:"+actualText)
    await assert.assertTrue(actualText.includes("Sorry"), `translation doesn't match for ${assistant}`);
    });
});
});