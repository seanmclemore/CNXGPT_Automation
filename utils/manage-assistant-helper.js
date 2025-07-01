//@ts-check
import { expect } from "@playwright/test";
import { PageFactory } from "../components/pageFactory";
import { Assertions } from "./assertions";
import { validateToastAlertMessage } from "./e-alerts-helper";
let factory;
let assert;
let manageAssistantPage;
let addAssistantPage;

export class ManageAssistantHelper {
  constructor(page) {
    this.page = page;
    factory = new PageFactory(page);
    assert = new Assertions(page);
    manageAssistantPage = factory.createPage("manageAssistantPage");
    addAssistantPage = factory.createPage("addAssistantPage");
  }

  async createNewAssistant(assistantFieldsObj) {
    await manageAssistantPage.addAssistantBtn.click();
    await manageAssistantPage.addAssistant(assistantFieldsObj);
    console.log(assistantFieldsObj.name);
    const isDisplayed = await validateToastAlertMessage(this.page, assistantFieldsObj.name + " has been added");
    await assert.assertTrue(isDisplayed);
  }

  async verifyFieldValueOnAssistant(assistantFieldsObj) {
    await manageAssistantPage.searchAssistant(assistantFieldsObj.name);
    const editBtn = this.page.locator("div.divTableCell i.fa-pen-to-square").nth(0);
    await editBtn.waitFor({ state: "visible" });
    await editBtn.click();

    await assert.assertInputValue(addAssistantPage.assistantName, assistantFieldsObj.name);
    if (assistantFieldsObj.category !== "") {
      await expect(addAssistantPage.category).toHaveValue(assistantFieldsObj.category);
    }
    if (assistantFieldsObj.description !== "") {
      await assert.assertInputValue(addAssistantPage.description, assistantFieldsObj.description);
    }
    if (assistantFieldsObj.instructions !== "") {
      await assert.assertInputValue(addAssistantPage.instructions, assistantFieldsObj.instruction);
    }
    if (assistantFieldsObj.model !== "") {
      await expect(addAssistantPage.model).toHaveValue(assistantFieldsObj.model);
    }
    if (assistantFieldsObj.sharedWith !== "") {
      await assert.assertInputValue(addAssistantPage.sharedWith, assistantFieldsObj.sharedWith);
    }
    if (assistantFieldsObj.ownerName !== "") {
      await expect(this.page.locator("div.modal-content div.mb-3 div.scroll-div").first()).toContainText(
        assistantFieldsObj.ownerName
      );
    }

    const teamsContainer = this.page.locator("div.mb-3", {
      has: this.page.locator("label.form-label.sectionTitle", { hasText: "Teams:" }),
    });
    if (assistantFieldsObj.teams.length !== 0) {
      for (const teamName of assistantFieldsObj.teams) {
        await expect(teamsContainer).toContainText(teamName);
      }
    }

    await addAssistantPage.closeBtn.click();
    console.log("All assertion passed!");
  }
}
