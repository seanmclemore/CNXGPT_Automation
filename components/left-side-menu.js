/**
 * Represents the left side menu section of the web application.
 * Provides methods to interact with elements within the sidebar.
 * Validate share link for the chat conversation 
* In this class there is a constructor for the LeftSideMenu class
* Takes a Playwright page object as input
* Define element locators for various UI elements in the left side menu
* @author Lalitha
*/

export class LeftSideMenu {
  constructor(page) {
    this.page = page;    
    this.newChat = page.locator("button[data-state='closed']").first();
    this.leftChatBtn = page.locator("button[data-state='closed']").nth(1);
    this.leftChatMessage = page.locator('(//div[@title="Assistant"]//following::div)[1]');    
    this.shareButton = page.getByText('Share');
    this.createLink = page.getByText('Create link');
    this.copyLink = page.getByText('Copy link');
    this.headerLink = page.locator("button#export-share");
    this.updateLink = page.getByText('Update link');
    this.profile = page.getByText('S. Lalitha .');
    this.settings = page.getByText('Settings');
    this.manage = page.getByText('Manage');
    this.manageFirstLink = page.getByTestId('convo-item[3]');
    this.linkResponseContent = page.getByText('Can you tell me a fun fact?');
    this.headerShareBtn = page.locator("//button[@id='presets-button']");
  }

  /*
  * This method is to click on new chat window 
  * @author Lalitha 
  */

  async newChatWindow() {
    try {
      await this.newChat.click();
    } catch (error) {
      console.error("Error clicking new chat button:", error);
    }
  }

  /*
  * This method is to click on new chat in the left side panel
  * @author Lalitha 
  */

  async leftPanelShareLink() {
    try {
      await this.leftChatBtn.click();
      console.log("Clicked on the new chat in the left side panel");
    } catch (error) {
      console.error("Error clicking left chat button:", error);
    }
  }

  /*
  * This method is to click on share button and create link from the 
  * new chat in the left side panel 
  * @author Lalitha 
  */

  async leftSharedLink() {
    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      await this.shareButton.click();
      await this.createLink.click();
      console.log("Clicked on the shareButton and createLink")
    } catch (error) {
      console.error("Error clicking share or create link button:", error);      
    }
  }

  /*
  * This method is to copy the link and open a window to 
  * validate the prompt message 
  * @author Lalitha 
  */
  async copyLinkNewWindow(promptMessage) {
    await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 second
    await this.copyLink.click();
    const val = await this.page.evaluate(() => navigator.clipboard.readText());
    console.log('Clipboard text:', val);
    const newContext = await this.page.context();
    const newPage = await newContext.newPage();
    await newPage.goto(val);
    await newPage.waitForLoadState('networkidle');
    console.log("check for the page=" + JSON.stringify(newPage));
    const content = await newPage.content();
    console.log(content);    
    try {
      const linkResponse = await newPage.locator('text=' + promptMessage);;
      const capturedText = await linkResponse.innerText();
      await new Promise(resolve => setTimeout(resolve, 10000)); // Capture the text
      console.log("Actual Text : " + capturedText);
      return capturedText;
    } catch (error) {
      console.error("Error finding chat response:", error); // Log the error
    }
  }

  /*
  * This method is to access shared link through user profile
  * return prompt message  
  * @author Lalitha 
  */
  async profileSharedLinkSteps() {
    await this.profile.waitFor('your-selector', { visible: true });
    await this.profile.click();
    await this.settings.click();
    await this.manage.click();
    await this.manageFirstLink.click();
    try {
      const newContext = await this.page.context();
      const newPage = await newContext.newPage();
      const linkResponse = await newPage.locator('text=' + promptMessage);
      const capturedText = await linkResponse.innerText(); // Capture the text
      console.log(capturedText);
      return capturedText;
    } catch (error) {
      console.error("Error finding chat response:", error); // Log the error
    }
  }

  /*
  * This method is to click on the left chat message and header link for the share button
  * Calling the method leftsharedLink
  * @author Lalitha 
  */
  async headerShareLink() {
    try {
      await new Promise(resolve => setTimeout(resolve, 5000));
      await this.leftChatMessage.click();
      await this.headerLink.click();
      await new Promise(resolve => setTimeout(resolve, 5000));
      await this.leftSharedLink(); 
      console.log(" Calling leftsharedLink method ")
    } catch (error) {
      console.error("Error clicking elements for sharing:", error);
    }
  }

}

