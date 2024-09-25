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

test.describe('Browse website', () => {
    let baseTestInstance;
    let assert;
    let header;
    let prompt;
    let chatWindow;

    test.beforeEach(async ({ page }) => {
        const projectName = test.info().project.name; // Get the project name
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
    test(`Verify browse website is returning content for ${assistant}`, async () => {
    const browseUrl = "https://www.wikipedia.org/";
    console.log('Running test for:', assistant);

    await header.selectAssistant(assistant); 
   
    await prompt.enterTextInTextarea('show website content: '+ browseUrl);
    const isContentVerified = await chatWindow.browseWebsiteReturnContent(browseUrl, "Wikipedia", "Wikipedia Wikipedia" );
    assert.assertTrue(isContentVerified, `Unable to verify the page content for ${assistant}`);
    });
});
});