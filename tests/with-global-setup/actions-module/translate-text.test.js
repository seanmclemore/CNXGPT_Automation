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
const textToTranslate = "Hello world";
const expectedTranslation = "Hola mundo";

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
    test(`Perform basic translation ${assistant}`, async () => {
    console.log('Running test for:', assistant);

    await header.selectAssistant(assistant); 
   
    await prompt.enterTextInTextarea('Translate from english to spanish the following: '+textToTranslate);
    const actualText = await chatWindow.getTranslationContentFromChatResponse(assistant, expectedTranslation);
    assert.assertTrue(actualText.includes(expectedTranslation), `translation doesn't match for ${assistant}`);
    });
});

assistants.forEach(assistant => {
    test(`Translation: Idiomatic expressions ${assistant}`, async () => {
    console.log('Running test for:', assistant);

    await header.selectAssistant(assistant); 
   
    await prompt.enterTextInTextarea('Translate "kick the bucket" from English to Spanish and verify if the translation reflects the idiomatic meaning or literal meaning.');
    const actualText = await chatWindow.getTranslationContentFromChatResponse(assistant, "estirar");
    console.log("Actual text in test class:"+actualText)
    assert.assertTrue(actualText.includes("estirar"), `translation doesn't match for ${assistant}`);
    });
});

assistants.forEach(assistant => {
    test(`Translation: Between Multiple Languages ${assistant}`, async () => {
    console.log('Running test for:', assistant);

    await header.selectAssistant(assistant); 
   
    await prompt.enterTextInTextarea('Translate "Good morning" from English to Japanese, Russian, and Arabic to verify correctness.');
    
    const actualText = await chatWindow.getTranslationContentFromChatResponse(assistant, "おはよう");
    console.log("Actual text in test class:"+actualText)
    assert.assertTrue(actualText.includes("おはよう"), `translation doesn't match for ${assistant}`);

    const actualText2 = await chatWindow.getTranslationContentFromChatResponse(assistant, "Доброе");
    console.log("Actual text in test class:"+actualText2)
    assert.assertTrue(actualText2.includes("Доброе"), `translation doesn't match for ${assistant}`);

    const actualText3 = await chatWindow.getTranslationContentFromChatResponse(assistant, "صباح الخير");
    console.log("Actual text in test class:"+actualText3)
    assert.assertTrue(actualText3.includes("صباح الخير"), `translation doesn't match for ${assistant}`);
    });
});

});