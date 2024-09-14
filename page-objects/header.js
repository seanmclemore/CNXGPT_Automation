// page-objects/Header.js
export class Header {
    constructor(page) {
        this.page = page;
        this.comboboxButton = page.locator('button[role="combobox"]');
        this.comboboxInput = page.locator('input[role="combobox"]');
    }
  
   
    async openCombobox() {
        await this.comboboxButton.waitFor({ state: 'visible', timeout: 10000 });
        await this.comboboxButton.click();
      }
    
      async enterTextInCombobox(text) {
        await this.comboboxInput.fill(text);
      }
    
      async selectAssistant(text) {
        // Locator for the span element containing the specified text
        const spanLocator = this.page.locator('span', { hasText: text });
        
        // Wait for the span element to be visible
        await expect(spanLocator).toBeVisible({ timeout: 10000 });
        console.log(`Span element containing "${text}" is visible.`);
        
        // Click the span element
        await spanLocator.click();
        console.log(`Clicked the span element containing "${text}".`);
      }

  }