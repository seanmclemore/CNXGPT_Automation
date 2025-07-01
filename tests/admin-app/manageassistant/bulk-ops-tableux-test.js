/**
 * @module ManageAssistants
 *
 * This module covers test cases for manage assistant page
 *
 * The test suite includes:
 *
 ***Test Cases Covered**:
 * Verify bulk operation functionality
 * Verify bulk delete functionality
 * Verify column sort functionality
 * Verify pagination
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
        ownerName: "Sumit Agrawal",
        sharedWith: "Share only with Team",
        teams: ["QATest1"],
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

    test("Verify bulk operation functionality on manage assistant page", async ({
      manageAssistantPage,
      adminTab,
      assert,
    }) => {
      await manageAssistantPage.itemsPerPage.waitFor({ state: "visible" });
      await manageAssistantPage.itemsPerPage.fill("2");
      await manageAssistantPage.paginationArrowBtn.click();

      await manageAssistantPage.selectAllBtn.click();

      await manageAssistantPage.bulkModelUpdateBtn.click();
      await adminTab.locator("#modelSelect").selectOption("gpt-4o");
      await adminTab.getByRole("button", { name: "Assign Model" }).click();

      const modelColumnsCount = adminTab.locator(".divTableRow .divTableCell:nth-of-type(4)");
      const count = await modelColumnsCount.count();
      for (let i = 0; i < count; i++) {
        await assert.assertElementContainsText(modelColumnsCount.nth(i), "gpt-4o");
      }
    });

    test("Verify bulk delete functionality on manage assistant page", async ({
      manageAssistantPage,
      assert,
      adminTab,
    }) => {
      console.log("Create two new assistant");
      for (let i = 1; i < 3; i++) {
        assistantFieldsObj.name = assistantName.concat("temp") + i;
        console.log("Assistant name: " + assistantFieldsObj.name);
        assistantFieldsObj.teams = ["QATest1", "QATest2"];
        console.log(assistantFieldsObj);
        await manageAssistantHelper.createNewAssistant(assistantFieldsObj);
      }

      console.log("Search for the assistant using search box");
      await manageAssistantPage.searchAssistant("temp");

      await manageAssistantPage.selectAllBtn.waitFor({ state: "visible" });
      await manageAssistantPage.selectAllBtn.click();

      console.log("Click on delete assistant link");
      await adminTab.locator(".divTableRow  i.fa-trash").nth(1).click();

      console.log("validate delete confirmation message on pop up");
      await manageAssistantPage.removeAssistantconfirmationBtn.waitFor({ state: "visible" });
      await assert.assertElementContainsText(adminTab.locator(".modal-body p"), "assistants will be deleted.");
      console.log("Click on Remove button");
      await manageAssistantPage.removeAssistantconfirmationBtn.click();

      await adminTab.waitForLoadState("domcontentloaded");
      await adminTab.waitForTimeout(4000);

      console.log("Verify assistant are no more exist on the table");
      await manageAssistantPage.searchAssistant("temp");

      // Wait for the search operation to complete by ensuring the result element is visible/updated
      await adminTab.waitForSelector("form span:nth-child(3)", { state: "visible" });
      await assert.assertElementContainsText(adminTab.locator("form span").nth(2), "0");
    });

    test("Verify column sort functionality on manage assistant page", async ({
      manageAssistantPage,
      adminTab,
      assert,
    }) => {
      await manageAssistantPage.itemsPerPage.waitFor({ state: "visible" });
      await manageAssistantPage.itemsPerPage.fill("10");
      await manageAssistantPage.paginationArrowBtn.click();
      await adminTab.waitForTimeout(4000);
      let modelColumnsCount = adminTab.locator(".divTableRow .divTableCell:nth-of-type(2)");
      let count = await modelColumnsCount.count();
      const data = [];
      for (let i = 0; i < count; i++) {
        data.push(await modelColumnsCount.nth(i).textContent());
      }
      data.sort();
      console.log("data: " + data);
      await adminTab.getByRole("button", { name: "Category" }).click();
      await adminTab.getByRole("button", { name: "Assistant Name" }).click();
      await adminTab.waitForTimeout(2000);
      modelColumnsCount = adminTab.locator(".divTableRow .divTableCell:nth-of-type(2)");
      count = await modelColumnsCount.count();
      const actualData = [];
      for (let i = 0; i < count; i++) {
        actualData.push(await modelColumnsCount.nth(i).textContent());
      }
      console.log("actualData: " + actualData);
      await assert.assertArrayContainsAllElements(data, actualData);
    });

    test("Verify pagination,select all and clear all button functionality", async ({
      manageAssistantPage,
      adminTab,
      assert,
    }) => {
      await manageAssistantPage.itemsPerPage.waitFor({ state: "visible" });
      await manageAssistantPage.itemsPerPage.fill("5");
      await manageAssistantPage.paginationArrowBtn.click();
      await adminTab.waitForTimeout(2000);

      await manageAssistantPage.selectAllBtn.waitFor({ state: "visible" });
      await manageAssistantPage.selectAllBtn.click();
      await adminTab.waitForTimeout(2000);

      let checkboxColumn = adminTab.locator(".divTableRow .divTableCell:nth-of-type(1) input");
      let count = await checkboxColumn.count();
      await assert.assertEquals(count, 5);
      for (let i = 0; i < count; i++) {
        await assert.assertIsChecked(checkboxColumn.nth(i), `Team checkbox at index ${i} should be checked.`);
      }

      await manageAssistantPage.clearAllBtn.waitFor({ state: "visible" });
      await manageAssistantPage.clearAllBtn.click();
      await adminTab.waitForTimeout(2000);

      checkboxColumn = adminTab.locator(".divTableRow .divTableCell:nth-of-type(1) input");
      count = await checkboxColumn.count();

      for (let i = 0; i < count; i++) {
        await assert.assertIsNotChecked(checkboxColumn.nth(i), `Team checkbox at index ${i} should not be checked.`);
      }

      await manageAssistantPage.gotoPageTxtBox.waitFor({ state: "visible" });
      await manageAssistantPage.gotoPageTxtBox.fill("3");

      await manageAssistantPage.paginationArrowBtn.click();
      await assert.assertHasAttribute(
        adminTab.locator("ul.pagination li").nth(4),
        "class",
        "page-item active",
        "Expected page 5 to be active."
      );
    });
  }
);
