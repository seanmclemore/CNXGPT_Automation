/**
 * Represents the header section of the web application.
 * Provides methods to interact with elements within the header.
 */
export class ChatWindow {
    constructor(page) {
        this.page = page;
       this.browserWebsite = page.getByRole('button', { name: 'Ran browsewebsite' })

    }

    async browseWebsiteReturnCOntent(url, title, text) {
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
}