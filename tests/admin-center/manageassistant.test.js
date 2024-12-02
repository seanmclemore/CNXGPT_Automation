//@ts-check
/**
 * @module ManageAssistants
 *
 * This module covers test cases for manage assistant page
 *
 * The test suite includes:
 *
 ***Test Cases Covered**:
 * Create new assistant and validate field values
 * Update existing assistant and validate field values
 * Delete assisant
 * Validate confirmation pop up after create/update/delete action
 * @author Sumit Agrawal
 */

import { test } from "@playwright/test";
import { PageFactory } from "../../components/pageFactory";
import { ManageAssisantHelper } from "../../utils/manage-assistant-helper";

test.describe("Check manage assistant functionality", { tag: "@regression" }, () => {
  let adminLoginPage;
  let factory;
  let adminCenterLeftMenu;
  let randomNum;
  let manageAssistantPage;
  let page;
  let assistantName;
  let addAssistantPage;
  let manageAssistantHelper;
  let assistantFieldsObj;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    factory = new PageFactory(page);
    adminLoginPage = factory.createPage("adminCenterlogin");

    adminCenterLeftMenu = factory.createComponent("adminCenterLeftPanel");
    manageAssistantPage = factory.createPage("manageAssistantPage");

    manageAssistantHelper = new ManageAssisantHelper(page);
    assistantFieldsObj = {
      name: "",
      category: "CX",
      description: "test",
      instruction: "test",
      model: "gpt-4o",
      ownerSearchKeyword: "sum",
      ownerName: "Sumit Agrawal",
      sharedWith: "Share only with Team",
      teams: ["CNX"],
    };

    randomNum = Math.floor(Math.random() * 1000);
    assistantName = "automation" + randomNum;
    console.log("Assistant name: " + assistantName);
    addAssistantPage = factory.createPage("addAssistantPage");
    console.log("Navigate to admin center login page");
    // @ts-ignore
    await adminLoginPage.navigateToAdminLogin();
  });

  test.afterEach(async () => {
    await page.close();
  });

  test("Create new team assistant using manage assistant page", async () => {
    console.log("navigate to admin portal amanage assistant page");
    await adminCenterLeftMenu.navigateToManageAssistantsUrl();
    assistantFieldsObj.name = assistantName;
    assistantFieldsObj.teams = ["CNX", "Engineering"];
    console.log(assistantFieldsObj);
    await manageAssistantHelper.createNewAssistant(assistantFieldsObj);

    console.log("Validate fields on newly created assistant");
    await manageAssistantHelper.verifyFieldValueOnAssistant(assistantFieldsObj);

    await manageAssistantPage.deleteAssistant(assistantName);
  });

  test("Create new private assistant using manage assistant page", async () => {
    console.log("navigate to admin portal amanage assistant page");
    await adminCenterLeftMenu.navigateToManageAssistantsUrl();

    console.log("Create new assistant assistant");
    assistantFieldsObj.name = assistantName;
    assistantFieldsObj.sharedWith = "Private";
    assistantFieldsObj.model = "gpt-4o-mini";
    assistantFieldsObj.teams = "";
    await manageAssistantHelper.createNewAssistant(assistantFieldsObj);

    console.log("Validate fields on newly created assistant");
    await manageAssistantHelper.verifyFieldValueOnAssistant(assistantFieldsObj);
  });

  test("Update existing assistant using manage assistant page", async () => {
    console.log("navigate to admin portal amanage assistant page");
    await adminCenterLeftMenu.navigateToManageAssistantsUrl();
    console.log("Fetch first assistant name from the list");
    const assistName = await page.locator(".divTableRow:nth-of-type(1) div.divTableCell:nth-of-type(2)").textContent();
    console.log("Assistant name " + assistName);
    assistantFieldsObj.name = assistName;
    assistantFieldsObj.description = "testupdated";
    assistantFieldsObj.instruction = "updated instruction";
    assistantFieldsObj.model = "gpt-4o-mini";
    assistantFieldsObj.category = "";
    assistantFieldsObj.sharedWith = "";
    assistantFieldsObj.teams = "";
    console.log("Click on edit assistant link");
    await page.locator("div.divTableCell i.fa-pen-to-square").nth(0).click();

    console.log("Update description field");
    await addAssistantPage.description.click();
    await addAssistantPage.description.fill("testupdated");

    console.log("Update instruction field");
    await addAssistantPage.instructions.fill("updated instruction");

    console.log("Update model field");
    await addAssistantPage.model.selectOption("gpt-4o-mini");

    console.log("Update owner field");
    await page.locator("form").filter({ hasText: "Assistant Name Category" }).getByRole("textbox").nth(4).click();
    await page.locator("form").filter({ hasText: "Assistant Name Category" }).getByRole("textbox").nth(4).fill("sum");

    await page.getByLabel("Sumit Agrawal").check();

    console.log("Click on Update button");
    await addAssistantPage.UpdateBtn.waitFor({ state: "visible" });
    await addAssistantPage.UpdateBtn.click();
    await manageAssistantHelper.verifyFieldValueOnAssistant(assistantFieldsObj);
  });
});
