//@ts-check
import { expect } from "@playwright/test";
import { PageFactory } from "../components/pageFactory";
import { Assertions } from "../utils/assertions";
import { validateToastAlertMessage } from "../utils/e-alerts-helper";
let factory;
let assert;

let manageAssistantPage;
let addAssistantPage;

export class ManageAssisantHelper {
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
    const isdisplayed = await validateToastAlertMessage(this.page, assistantFieldsObj.name + " has been added");
    assert.assertTrue(isdisplayed);
  }

  async verifyFieldValueOnAssistant(assistantFieldsObj) {
    await manageAssistantPage.searchAssistant(assistantFieldsObj.name);
    const teamCell = this.page.locator(`div.divTableCell`, {
      hasText: assistantFieldsObj.name,
    });
    const row = teamCell.locator("..");
    const editBtn = row.locator("div.divTableCell i.fa-regular.fa-pen-to-square.icon-small");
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
    if (assistantFieldsObj.owner !== "") {
      await expect(this.page.locator("div.modal-content div.mb-3 div.scroll-div").first()).toHaveText(
        assistantFieldsObj.ownerName
      );
    }

    if (assistantFieldsObj.teams.length !== 0) {
      assistantFieldsObj.teams.forEach(async (teamName) => {
        await expect(addAssistantPage.teams.filter({ hasText: teamName })).toBeChecked();
      });
    }

    await addAssistantPage.closeBtn.click();
    console.log("All assertion passed!");
  }
}
