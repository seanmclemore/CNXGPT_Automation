/**
 * Represents the window section of the chat, where the user can see the actual conversation.
 * Provides methods to interact with elements within this window.
 */
export class ChatWindow {
    constructor(page) {
        this.page = page;
       this.browserWebsite = page.getByRole('button', { name: 'Ran browsewebsite' })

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

    async getTranslationContentFromChatResponse(assistantName, searchText) {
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


    
}