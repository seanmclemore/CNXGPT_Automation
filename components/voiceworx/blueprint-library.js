/**
 * Represents the blueprint section of the voiceworx web application,
 * where you select the type of assistant you wish to create.
 * @author Sean Mclemore
 */
import { VoiceworxHeader } from "./voiceworx-header";
import { retryClickAndWait } from "../../utils/retryClick";

export class BlueprintLibrary {
  constructor(page) {
    this.page = page;
    this.voiceworxHeader = new VoiceworxHeader(this.page);
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.createAssistantBtn = this.page.getByRole("button", { name: " Create App " }).last();
    this.assistantNameTbx = this.page.getByRole("textbox", { name: "This name will be used while" });
    this.assistantDescriptionTbx = this.page.getByRole("textbox", { name: "Assistant Description  (Required)" });
    this.blueprintNextBtn = page.locator("#btnNext");
    this.searchBar = page.getByPlaceholder("Search system name or use case");
    this.servicesLbl = page.locator("#kt_tabs_ServicesProducts_2").getByText("Services (Optional)");
    this.faqheading = page.getByRole("heading", { name: "FAQs (Optional)" });
    this.assistantDetailsHeading = page.getByRole("heading", { name: "Assistant Details" });
    this.additionalInfoLbl = page.locator("#kt_tabs_Training_2").getByText("Additional Information - Text");
    this.blueprintSaveBtn = page.locator("#btnSaveFromBlueprint");
    this.voiceworxHeader.setPage(this.page);
    this.successfulIcon = page.getByTitle("Success");
    this.closeBtn = page.getByRole("button", { name: "Close" });
  }
  /**
   * Searches for an assistant using the specified search text.
   *
   * This method waits for the search bar to become visible, then fills it with the provided search text.
   *
   * @async
   * @param {string} searchText - The text to search for in the assistant search bar.
   *
   * @throws {Error} If the search bar does not become visible within the timeout period.
   */
  async searchAssistant(searchText) {
    await this.searchBar.waitFor({ state: "visible" });
    await this.searchBar.fill(searchText);
  }

  /**
   * Creates a new assistant using the specified assistant name.
   *
   * This method navigates through a series of steps to create an assistant, filling in necessary information and progressing through the setup screens.
   * It includes retry logic to handle slow-loading pages or transitions.
   *
   * @async
   * @param {string} assistantName - The name of the assistant to create.
   * @param assistantDescription
   * @author Sean Mclemore
   */
  async createAssistant(assistantName, assistantDescription) {
    await this.voiceworxHeader.addNewAssistantBtn.click();
    await this.searchAssistant("GPT Service Assistant 3.1");
    await this.createAssistantBtn.waitFor({ state: "visible" });
    await this.createAssistantBtn.click();
    await this.assistantNameTbx.waitFor({ state: "visible" });
    await this.assistantNameTbx.clear();
    await this.assistantNameTbx.fill(assistantName);
    await this.assistantDescriptionTbx.clear();
    await this.assistantDescriptionTbx.fill(assistantDescription);
    await this.blueprintNextBtn.click();
    await this.servicesLbl.waitFor({ state: "visible" });
    await retryClickAndWait(this.blueprintNextBtn, this.faqheading, 5, 2000);
    await retryClickAndWait(this.blueprintNextBtn, this.assistantDetailsHeading, 5, 2000);
    await retryClickAndWait(this.blueprintNextBtn, this.additionalInfoLbl, 5, 2000);
    await retryClickAndWait(this.blueprintSaveBtn, this.successfulIcon, 2, 5000);
    await this.closeBtn.click();
  }
}
