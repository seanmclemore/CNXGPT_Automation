/**
 * @module ManageAssistants
 *
 * This module covers test cases for update assistant test
 *
 * The test suite includes:
 *
 ***Test Cases Covered**:
 * Update existing assistant and validate field values
 * @author Sumit Agrawal
 */

import { test } from "../../../fixtures/admin-center.fixture";
import { ManageAssistantHelper } from "../../../utils/manage-assistant-helper";

test.describe(
  "Check manage assistant functionality",
  { tag: ["@feature=adminCenter-manage-assistants", "@adminCenterRegression"] },
  () => {
    let randomNum;
    let assistantName;
    let manageAssistantHelper;
    let assistantFieldsObj;

    test.beforeEach(async ({ adminTab, adminCenterLoginPage, adminCenterLeftPanel }) => {
      manageAssistantHelper = new ManageAssistantHelper(adminTab);
      assistantFieldsObj = {
        name: "",
        category: "CX",
        description: "test",
        instruction: "test",
        model: "gpt-4o",
        ownerSearchKeyword: "sum",
        ownerName: "",
        sharedWith: "Share only with Team",
        teams: ["IXHE-QA-Test1"],
      };

      randomNum = Math.floor(Math.random() * 1000);
      assistantName = "automation" + randomNum;
      console.log("Assistant name: " + assistantName);
      console.log("Navigate to admin center login page");
      // @ts-ignore
      await adminCenterLoginPage.navigateToAdminLogin();

      console.log("navigate to admin portal amanage assistant page");
      // @ts-ignore
      await adminCenterLeftPanel.clickOnManageAssistantMenu();

      console.log("Added this line to load org database fully before doing any action on manage assistant page");
      await adminTab.reload();
    });

    test.afterEach(async ({ adminTab }) => {
      await adminTab.close();
    });

    test("Update existing assistant using manage assistant page", async ({ adminTab, addAssistantPage }) => {
      console.log("Fetch first assistant name from the list");
      const assistName = await adminTab
        .locator(".divTableRow:nth-of-type(1) div.divTableCell:nth-of-type(2)")
        .textContent();
      console.log("Assistant name " + assistName);
      assistantFieldsObj.name = assistName;
      assistantFieldsObj.description = "testupdated";
      assistantFieldsObj.instruction = "updated instruction";
      assistantFieldsObj.model = "gpt-4o";
      assistantFieldsObj.category = "";
      assistantFieldsObj.sharedWith = "";
      assistantFieldsObj.teams = "";
      assistantFieldsObj.ownerName = "";
      console.log("Click on edit assistant link");
      await adminTab.locator("div.divTableCell i.fa-pen-to-square").nth(0).click();

      console.log("Update description field");
      await addAssistantPage.description.click();
      await addAssistantPage.description.fill("testupdated");

      console.log("Update instruction field");
      await addAssistantPage.instructions.fill("updated instruction");

      console.log("Update model field");
      await addAssistantPage.model.selectOption("gpt-4o");

      console.log("Update owner field");
      const isOwnerDisplayed = await adminTab.locator("div.modal-content div.mb-3 div.scroll-div").first().isVisible();
      if (!isOwnerDisplayed) {
        await adminTab
          .locator("form")
          .filter({ hasText: "Assistant Name Category" })
          .getByRole("textbox")
          .nth(4)
          .click();
        await adminTab
          .locator("form")
          .filter({ hasText: "Assistant Name Category" })
          .getByRole("textbox")
          .nth(4)
          .fill("sum");

        await adminTab.getByLabel("Sumit Agrawal").check();
      }
      console.log("Click on Update button");
      await addAssistantPage.UpdateBtn.waitFor({ state: "visible" });
      await addAssistantPage.UpdateBtn.click();
      await manageAssistantHelper.verifyFieldValueOnAssistant(assistantFieldsObj);
    });
  }
);
