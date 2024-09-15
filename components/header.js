/**
 * Represents the header section of the web application.
 * Provides methods to interact with elements within the header.
 */
export class Header {
    constructor(page) {
        this.page = page;
       this.comboboxButton = page.getByRole('combobox');
    }
   
      async selectAssistant(text) {
        await this.comboboxButton.click();
        console.log('Clicked the combobox button.');

        await this.comboboxButton.fill(text);
        console.log('Entered text into the combobox input.');

        await this.page.locator('span', { hasText: text }).click();
        console.log('selected assistant: '+text);
      }

  }