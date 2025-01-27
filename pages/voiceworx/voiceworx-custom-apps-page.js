import { VoiceworxNavigationBar } from "../../components/voiceworx/voiceworx-navigation";
/**
 * Represents the custom apps page of the voiceworx web application.
 */
export class VoiceworxCustomAppsPage {
  constructor(page) {
    this.page = page;
    this.voiceworxNavigation = new VoiceworxNavigationBar(this.page);
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.customAppssearchBar = page.getByLabel("Search:");
    this.selectOptionCustomApp = page.getByRole("button", { name: "Select" });
    this.publishTab = page.getByRole("tab", { name: "Publish" });
    this.editAssistant = page.getByRole("button", { name: "Edit" });
    this.enableApiAccess = page.locator('label[for="switchEnableAPIAccess_1_3"]');
    this.editAppPublishingSaveBtn = page.getByRole("button", { name: "Save" });
    this.voiceworxNavigation.setPage(this.page);
  }

  async publishVoiceworxAssistant(assistantName) {
    await this.voiceworxNavigation.navigateToCustomAppsPageUrl();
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
