import { PageFactory } from "../../components/pageFactory";
let voiceworxNavigation;
/**
 * Represents the custom apps page of the voiceworx web application.
 */
export class VoiceworxCustomAppsPage {
  constructor(page) {
    const factory = new PageFactory(page);
    this.page = page;
    voiceworxNavigation = factory.createComponent("voiceworxNavigation");
    this.customAppssearchBar = page.getByLabel("Search:");
    this.selectOptionCustomApp = page.getByRole("button", { name: "Select" });
    this.publishTab = page.getByRole("tab", { name: "Publish" });
    this.editAssistant = page.getByRole("button", { name: "Edit" });
    this.enableApiAccess = page.locator('label[for="switchEnableAPIAccess_1_3"]');
    this.editAppPublishingSaveBtn = page.getByRole("button", { name: "Save" });
  }
  async publishVoiceworxAssistant(assistantName) {
    await voiceworxNavigation.navigateToCustomAppsPageUrl();
    await this.searchInCustomAppsList(assistantName);
    await this.page.getByRole("row", { name: assistantName }).getByRole("button").click();
    await this.selectOptionCustomApp.click();
    await this.publishTab.click();
    await this.page.getByRole("row", { name: assistantName }).getByRole("button").click();
    await this.editAssistant.click();
    await this.enableApiAccess.click();
    await this.editAppPublishingSaveBtn.click();
  }

  async searchInCustomAppsList(searchText) {
    const searchElementResult = await this.page.locator(`a[title*="${searchText}"]`);
    await this.customAppssearchBar.waitFor({ state: "visible" });
    await this.customAppssearchBar.fill(searchText);
    await this.customAppssearchBar.press("Enter");
    await searchElementResult.waitFor({ state: "visible" });
  }
}
