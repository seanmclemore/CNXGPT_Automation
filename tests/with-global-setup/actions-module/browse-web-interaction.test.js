import { test } from '@playwright/test';
import { LoginPage } from '../../../pages/login-page';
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
    test(`Verify browse website is returning content for ${assistant}`, async () => {
    const searchText = /Wikipedia/i;
    const query = 'https://www.wikipedia.org/';
    
    await chatWindow.verifyChatResponse(assistant, query, searchText,
    (actualContent, searchText) => assert.assertMatchesRegex(actualContent,searchText, `The text does not match. search text: ${searchText} 'and content:${actualContent}`));
    });
});

    assistants.forEach(assistant => {
        test(`BUG FIX: https://dev.azure.com/CNX-GENAI/CNXChatGPT/_workitems/edit/699 - Verify browse website is returning content using url with parameters ${assistant}`, async () => {
        const searchText = /Walmart|Hammer|CAPTCHA/i;
        const query = 'https://www.walmart.com/ip/Hyper-Tough-16-Ounce-Claw-Hammer-with-Fiberglass-Handle-2124V/312771942?classType=REGULAR&athbdg=L1200';
        
        await chatWindow.verifyChatResponse(assistant, query, searchText,
        (actualContent, searchText) => assert.assertMatchesRegex(actualContent,searchText, `The text does not match. search text: ${searchText} 'and content:${actualContent}`));
        });
});


});