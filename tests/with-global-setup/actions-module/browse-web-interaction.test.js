import { test } from '@playwright/test';
import BaseTest from '../../../base-test';
import { Assertions } from '../../../utils/assertions';
import { Header } from '../../../components/header';
import { Prompt } from '../../../components/prompt';
import { ChatWindow } from '../../../components/chat-window';
import { join } from 'path';
import { readFileSync } from 'fs';

// Load the assistants from the JSON file
const assistantsFilePath = join(__dirname, '../../../test-data/assistants.json');

const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe('Browse website @regression', () => {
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
    test.only(`Verify browse website is returning content for ${assistant}`, async () => {
    const searchText = /Wikipedia/i;
    const query = 'https://www.wikipedia.org/';
    
    await chatWindow.verifyChatResponse(assistant, query, searchText,
    (actualContent, searchText) => assert.assertMatchesRegex(actualContent,searchText, `The text does not match. search text: ${searchText} 'and content:${actualContent}`));
    });
});

    assistants.forEach(assistant => {
        test(`BUG https://dev.azure.com/CNX-GENAI/CNXChatGPT/_workitems/edit/699 -Verify browse website is returning content using url with parameters ${assistant}`, async () => {
        const searchText = /Walmart|Hammer/i;
        const query = 'https://www.walmart.com/ip/Hyper-Tough-16-Ounce-Claw-Hammer-with-Fiberglass-Handle-2124V/312771942?classType=REGULAR&athbdg=L1200';
        
        await chatWindow.verifyChatResponse(assistant, query, searchText,
        (actualContent, searchText) => assert.assertMatchesRegex(actualContent,searchText, `The text does not match. search text: ${searchText} 'and content:${actualContent}`));
        });
});


});