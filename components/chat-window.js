/**
 * Represents the window section of the chat, where the user can see the actual conversation.
 * Provides methods to interact with elements within this window.
 */
const { Header } = require('../components/header');
const { Prompt } = require('../components/prompt');

let header;
let prompt;
export class ChatWindow {
    constructor(page) {
       this.page = page;
       this.browserWebsite = page.getByRole('button', { name: 'Ran browsewebsite' })
       header = new Header(this.page);
       prompt = new Prompt(this.page);
    }

/**
 * Asynchronously retrieves and verifies website content based on a specified URL,
 * title, and text by interacting with a chat assistant interface.
 * 
 * This method waits for the assistant's response to become visible, then clicks
 * on the assistant combobox button. It extracts JSON data from the response,
 * verifies the specified properties, and logs the results.
 * 
 * @param {string} url - The expected URL to verify against the assistant's response.
 * @param {string} title - The expected title to verify against the assistant's response.
 * @param {string} text - The expected starting text to verify against the assistant's response.
 * 
 * @returns {Promise<boolean>} - Returns `true` if all checks (URL, title, and text) 
 *                               pass; otherwise, returns `false`.
 * 
 * @throws {Error} - Throws an error if the JSON parsing fails or if the expected 
 *                   elements are not found within the specified timeout.
 * 
 */
    async browseWebsiteReturnContent(url, title, text) {
        await this.browserWebsite.waitFor({ state: 'visible'});
        await this.browserWebsite.click();
        console.log('Clicked the assistant combobox button.');
       
        const divLocator = this.page.locator('div.max-h-32.overflow-y-auto.rounded-md.p-2.dark\\:bg-gray-700').filter({ hasText: '"URL": "https://www.' });
        await divLocator.waitFor({ state: 'visible' });

        const jsonText = await divLocator.innerText();
        console.log('text to verify: '+jsonText);
        const jsonObject = JSON.parse(jsonText);
      
        // Verify the required properties
        const urlCheck = jsonObject.URL === url;
        const titleCheck = jsonObject.TITLE === title;
        const textCheck = jsonObject.TEXT && jsonObject.TEXT.startsWith(text);
        console.log('Whole JSON Object:', JSON.stringify(jsonObject, null, 2));
        console.log('verified url: '+urlCheck);
        console.log('verified title: '+titleCheck);
        console.log('verified text: '+textCheck);

        return urlCheck && titleCheck && textCheck;
    }

/**
 * Retrieves the translation content from a chat response for a given assistant.
 *
 * This method searches for the specified text in the chat response for the provided assistant.
 * It waits for the element containing the text to become visible and extracts the inner text content.
 *
 * If the text is found, it logs and returns the content. If not, a warning is logged.
 * Errors encountered during the search process are also logged.
 *
 * @async
 * @param {string} assistantName - The name of the assistant for which to search the translation content.
 * @param {string} searchText - The text to search for in the chat response.
 * @returns {Promise<string>} - The inner text content of the found element, or an empty string if no text is found.
 * @author Sean Mclemore
*/
    async getContentFromChatResponse(assistantName, searchText) {
        let textContent = '';
        console.log('Searching for translation for: ' + assistantName + "...");
    
        const lastSpanLocator = this.page.getByText(searchText).first();
    
        try {
            await lastSpanLocator.waitFor({ state: 'visible' });
    
            const count = await lastSpanLocator.count();
            if (count > 0) {
                textContent = await lastSpanLocator.innerText();
                console.log('Text content found in span for ' + assistantName + ": " + textContent);
            } else {
                console.warn('No text found for ' + searchText);
            }
        } catch (error) {
            console.error('Error while searching for text:', error.message);
        }
        console.log("the text content for the translation is: " +textContent);
        return textContent;
    }

     // Helper function for running code tests
     async  verifyChatResponse(assistant, code, searchText, assertionMethod) {
        console.log('Running test for:', assistant);
        await header.selectAssistant(assistant);
        await prompt.enterTextInTextarea(code);
        const actualText = await this.getContentFromChatResponse(assistant, searchText);
        await assertionMethod(actualText, searchText, assistant);
    }
    
}