/**
 * Represents the header section of the voiceworx web application.
 * Provides methods to interact with elements within the header.
 * @author Sean Mclemore
 */
import { verifyElementPresence } from "../../utils/actions";
import { handleDialog } from "../../utils/e-alerts-helper";

export class AssistantPublishList {
  constructor(page) {
    this.page = page;
    this.dropdownDeleteOption = this.page.getByRole("link", { name: "Delete" });
  }
  /**
   * Searches for an assistant using the specified search text.
   *
   * This method waits for the search bar to become visible, then fills it with the provided search text.
   *
   * @async
   *
   * @param assistantName
   * @author Sean Mclemore
   */
  async verifyAssistantName(assistantName) {
    const assistantNameTitle = this.page
      .locator(".kt-portlet__head-title.ng-binding")
      .filter({ hasText: assistantName })
      .first();
    return await verifyElementPresence(assistantNameTitle, 15000);
  }

  /**
   * Deletes a Voiceworx assistant by interacting with the UI.
   *
   * This method locates the assistant by its name, clicks the dropdown button associated
   * with the assistant, selects the delete option from the dropdown, and then handles
   * the dialog that confirms the deletion.
   *
   * @param {string} assistantName - The name of the assistant to be deleted.
   *
   * @author Sean McLemore
   */
  async deleteVoiceworxAssistant(assistantName) {
    const firstElementLocator = this.page.locator(`div.kt-portlet__head-label h3:has-text("${assistantName}")`).first();

    const dropdownButtonLocator = firstElementLocator
      .locator("..")
      .locator("..")
      .locator(".kt-portlet__head-toolbar .dropdown > .btn");
    await dropdownButtonLocator.waitFor({ state: "visible" });
    await dropdownButtonLocator.click();
    await this.dropdownDeleteOption.click();
    await handleDialog(this.page);
  }
}
