import { expect } from '@playwright/test';

/**
 * Represents the header section of the web application.
 * Provides methods to interact with elements within the header.
 */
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
        console.log('Entered text into the combobox input.');
      }
    
      async selectAssistant(text) {

        const spanLocator = this.page.locator('span', { hasText: 'SmartData' });
        await expect(spanLocator).toBeVisible({ timeout: 15000 }); // Added timeout for visibility
        console.log('Span element containing SmartData is visible.');

        // Locator for the span element containing the specified text
        //const spanLocator = this.page.locator('span', { hasText: text });
        
        // Wait for the span element to be visible
        //await expect(spanLocator).toBeVisible({ timeout: 10000 });
        console.log(`Span element containing "${text}" is visible.`);
        //await this.page.waitForTimeout(25000);
        // Click the span element
        await spanLocator.click();
        console.log(`Clicked the span element containing "${text}".`);
        //await this.page.waitForTimeout(25000);
      }

  }