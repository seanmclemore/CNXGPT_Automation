/**
 * Represents the left side menu section of the web application.
 * Provides methods to interact with elements within the sidebar.
 */
import { ChatWindow } from '../components/chat-window';
import { config } from '../sessions.config.js';

let chatWindow;

export class LeftSideMenu {
  constructor(page) {
    this.page = page;
    chatWindow = new ChatWindow(this.page);
    //this.chromeProject = config.projects.find(project => project.name === 'chrome');
    this.newChat = page.locator("(//button[@data-state='closed'])[1]");
    this.assistantListBtn = page.locator('(//button[@data-state="closed"])[2]');
    this.assistantListBtn = page.locator('(//div[@title="Assistant"]//following::div)[1]');
    this.shareButton = page.locator("//button[text()='Share']");
    this.createLink = page.locator("//button[text()='Create link']");
    this.copyLink = page.locator("//button[text()='Copy link']");
    this.exportLink = page.locator("//button[@id='export-share']");
    this.shareLink = page.locator("//button[text()='Share']");
    this.profile = page.locator("//div[contains(text(),'S. Lalitha')]");
    this.settings = page.locator("//a[contains(text(),'Settings')]");
    this.manage = page.locator("//button[contains(text(),'Manage')]");
    this.manageFirstLink = page.locator("//a[@data-testid='convo-item'])[3]");
    this.linkResponseContent = page.locator("//div[contains(text(),'Can you tell me a fun fact?')]");
    this.headerShareBtn  = page.locator("//button[@id='presets-button']");
  }
  async newChatWindow() {
    // Click the assistant list button first (if needed)        
    await this.newChat.click(); // Assuming this action precedes sharing
  }

  async leftPanelShareLink() {
    // Click the assistant list button first (if needed) 
    console.log("entered leftPanelShareLink ")       
    await this.assistantListBtn.click(); // Assuming this action precedes sharing
  }


  async sharedLinkSteps(promptMessage) {
    await new Promise(resolve => setTimeout(resolve, 2000));
    // Click the share button 
    await this.shareButton.click();
    // Click the Create link
    await this.createLink.click();
    // adding wait time
    await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 second

    // Click the Create link
    await this.copyLink.click();
    //Use async read method
    const val = await this.page.evaluate(() => navigator.clipboard.readText());

    console.log('Clipboard text:', val);
    // Create a new Playwright context using Chrome project settings
    const newContext = await this.page.context();
    const newPage = await newContext.newPage();
    // Navigate to the URL
    //await newPage.goto(val);    
    await newPage.goto(val);
    await newPage.waitForLoadState('networkidle');
    console.log("check for the page=" + JSON.stringify(newPage));
    //await newPage.waitForSelector(promptMessage); // Adjust selector as needed
    const content = await newPage.content();
    console.log(content);

       // Wait for the new page to load
      // await newPage.waitForLoadState('networkidle'); 
       
    //Capture the prompt message
    try {
      const linkResponse = await newPage.locator('text=' + promptMessage);;
      await new Promise(resolve => setTimeout(resolve, 5000));
      const capturedText = await linkResponse.innerText(); // Capture the text
      console.log("Actual Text : " + capturedText);      
      return capturedText;
    } catch (error) {
      console.error("Error finding chat response:", error); // Log the error
    }

  }


  async profileSharedLinkSteps() {
    await this.profile.waitFor('your-selector', { visible: true }); 
    await this.profile.click();
    await this.settings.click();
    await this.manage.click();
    await this.manageFirstLink.click();
       
    //Capture the prompt message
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

  
  async headerShareLink() {
    console.log("Method called");
    await this.headerShareBtn.click();
    await this.exportLink.click();

  }

  }


