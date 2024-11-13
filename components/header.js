/**
 * Represents the header section of the web application.
 * Provides methods to interact with elements within the header.
 */
export class Header {
    constructor(page) {
       this.page = page;
       this.comboboxButton = page.getByRole('combobox', { name: 'assistant' });
       this.presetBtn = page.locator('#shadcn-button');
       this.savePresetBtn = page.locator('button', { hasText: 'Save As Preset' });
    }
   
/**
 * Selects an assistant by its name from a combobox.
 *
 * This method performs the following actions:
 * 1. Clicks the combobox button to open the assistant selection dropdown.
 * 2. Fills the assistant's name into the input field.
 * 3. Selects the assistant by finding and clicking the corresponding label and text.
 *
 * Log messages are provided at each step for tracking actions.
 *
 * @async
 * @param {string} assistantName - The name of the assistant to be selected.
 */
      async selectAssistant(assistantName) {
        await this.page.waitForLoadState('domcontentloaded');
        await this.comboboxButton.waitFor({ state: 'visible'});
        await this.page.waitForLoadState('networkidle');
        await this.comboboxButton.click();
       console.log('Clicked the assistant combobox button.');

       // Wait for the input field to become visible after clicking
       const inputLocator = this.page.locator('input[role="combobox"]');
       await inputLocator.waitFor({ state: 'visible' });

       // Clear any previous input if necessary
       await inputLocator.fill(''); // Optional
       await inputLocator.fill(assistantName);
       console.log('Entered text into the assistant input.');

        const assistantLocator = this.page.getByLabel(assistantName).getByText(assistantName);
        await assistantLocator.waitFor({ state: 'visible'});
        await assistantLocator.click();
        console.log('Selected assistant: '+assistantName);
      }

      async savePreset(presetName) {
        await this.page.waitForTimeout(5000);
        await this.presetBtn.waitFor({ state: 'visible'});
        await this.presetBtn.click();
        await this.page.waitForTimeout(5000);
        await this.savePresetBtn.waitFor({ state: 'visible'});
        await this.savePresetBtn.click();

      }
  }