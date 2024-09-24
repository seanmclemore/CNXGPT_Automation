/**
 * Represents the header section of the web application.
 * Provides methods to interact with elements within the header.
 */
export class Header {
    constructor(page) {
        this.page = page;
       this.comboboxButton = page.getByRole('combobox');
    }
   
      async selectAssistant(assistantName) {
        await this.comboboxButton.click();
       console.log('Clicked the assistant combobox button.');

        await this.comboboxButton.fill(assistantName);
        console.log('Entered text into the assistant input.');

        await this.page.getByLabel(assistantName).getByText(assistantName).click();
        console.log('Selected assistant: '+assistantName);
      }

  }