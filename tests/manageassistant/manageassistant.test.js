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
 * Updated by @author Lalitha
 */

import { test } from "../../fixtures/admin-center.fixture";
const { expect } = require("@playwright/test");
import { ManageAssistantHelper } from "../../utils/manage-assistant-helper";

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
        ownerName: "Anthony Smith",
        sharedWith: "Share only with Team",
        teams: ["GPOQA01-Team", "Engineering"],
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
      //await adminTab.reload();
    });

    test.afterEach(async ({ adminTab }) => {
      await adminTab.close();
    });

    test.skip("Create new team assistant using manage assistant page", async ({
      adminTab,
      manageAssistantPage,
      addAssistantPage,
    }) => {
      assistantFieldsObj.name = assistantName;
      assistantFieldsObj.teams = ["GPOQA01-Team", "Engineering"];
      console.log(assistantFieldsObj);
      await manageAssistantHelper.createNewAssistant(assistantFieldsObj);

      console.log("Validate fields on newly created assistant");
      await manageAssistantHelper.verifyFieldValueOnAssistant(assistantFieldsObj);
      await adminTab.waitForTimeout(4000);
      await manageAssistantPage.addAssistantBtn.click();
      await manageAssistantPage.addAssistant(assistantFieldsObj);
      await adminTab.locator("role=alert").waitFor({ state: "visible" });
      await expect(adminTab.locator("role=alert")).toHaveText(
        "A duplicate assistant name has been detected. Please choose a unique name."
      );
      await addAssistantPage.closeBtn.click();
      await manageAssistantPage.deleteAssistant(assistantName);
    });

    test(
      "Create new private assistant using manage assistant page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async () => {
        console.log("Create new assistant assistant");
        assistantFieldsObj.name = assistantName;
        assistantFieldsObj.sharedWith = "Private";
        assistantFieldsObj.model = "gpt-4o";
        assistantFieldsObj.teams = "";
        await manageAssistantHelper.createNewAssistant(assistantFieldsObj);

        console.log("Validate fields on newly created assistant");
        await manageAssistantHelper.verifyFieldValueOnAssistant(assistantFieldsObj);
      }
    );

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

    test("Verify confirmation pop up on delete action", async ({ adminTab, assert, manageAssistantPage }) => {
      console.log("Click on delete assistant link");
      await adminTab.locator(".divTableRow  i.fa-trash").nth(0).click();
      await assert.assertElementVisible(adminTab.locator(".modal-dialog button.btn.btn-secondary"));
      await assert.assertElementVisible(manageAssistantPage.removeAssistantconfirmationBtn);
      await assert.assertElementVisible(adminTab.locator("button.btn-close"));
      await assert.assertElementContainsText(
        adminTab.locator(".modal-body p"),
        "Are you sure you want to remove this assistant?"
      );
      await adminTab.locator(".modal-dialog button.btn.btn-secondary").click();
    });

    const searchKeywords = [
      { name: "CX", index: 3 },
      { name: "gpt-4o", index: 4 },
      { name: "S. Lalitha .", index: 5 },
      { name: "Private", index: 6 },
      { name: "CNX, Engineering", index: 7 },
    ];
    searchKeywords.forEach((keyword) => {
      test(`Verify filtering assistant functionality: ${keyword.name}`, async ({ manageAssistantPage, adminTab }) => {
        console.log("navigate to admin portal manage assistant page");
        await manageAssistantPage.selectAllBtn.waitFor({ state: "visible" });
        await manageAssistantPage.selectAllBtn.click();
        await manageAssistantPage.showHideBtn.click();
        await adminTab.locator("table td input[id*='TeamsDisplay']").waitFor({ state: "visible" });

        for (const value of ["TeamsDisplay", "OwnersDisplay", "SharedWith"]) {
          try {
            const inputLocator = adminTab.locator(`input[id$='${value}']`);
            await inputLocator.waitFor();
            await inputLocator.check();
          } catch (error) {
            console.error(`Failed to check input with id ending in '${value}':`, error);
          }
        }

        await adminTab.getByRole("button", { name: "Ok" }).click();
        await manageAssistantPage.searchAssistant(keyword.name);
        const rows = adminTab.locator(`.divTableRow .divTableCell:nth-of-type(${keyword.index})`);
        const count = await rows.count();
        console.log(count);
        const specificKeywords = keyword.name.split(", ").map((kw) => kw.trim());
        for (let i = 0; i < count; i++) {
          const rowText = (await rows.nth(i).textContent()).trim();
          const containsKeyword = specificKeywords.some((kw) => rowText.includes(kw));

          // Assert that at least one keyword is found in each row
          await expect(containsKeyword).toBe(
            true,
            `Row ${i} does not contain any of the keywords: ${specificKeywords.join(", ")}`
          );
        }
      });
    });

    test("Verify bulk operation functionality on manage assistant page", async ({ manageAssistantPage, adminTab }) => {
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
        await expect(modelColumnsCount.nth(i)).toHaveText("gpt-4o");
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
        assistantFieldsObj.teams = ["CNX", "Engineering"];
        console.log(assistantFieldsObj);
        await manageAssistantHelper.createNewAssistant(assistantFieldsObj);
        await adminTab.waitForTimeout(4000);
      }

      console.log("Search for the assistant using search box");
      await manageAssistantPage.searchAssistant("temp");
      await adminTab.waitForLoadState("domcontentloaded");
      await adminTab.waitForTimeout(4000);

      await manageAssistantPage.selectAllBtn.waitFor({ state: "visible" });
      await manageAssistantPage.selectAllBtn.click();

      console.log("Click on edit assistant link");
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
      await expect(adminTab.locator("form span").nth(2)).toHaveText("0");
    });

    test("Verify column sort functionality on manage assistant page", async ({ manageAssistantPage, adminTab }) => {
      await manageAssistantPage.itemsPerPage.waitFor({ state: "visible" });
      await manageAssistantPage.itemsPerPage.fill("10");
      await manageAssistantPage.paginationArrowBtn.click();

      // Ensure time is given for content to refresh
      await adminTab.waitForTimeout(4000);

      // Collect initial data for sorting verification
      const modelColumnsCount = adminTab.locator(".divTableRow .divTableCell:nth-of-type(2)");
      let count = await modelColumnsCount.count();
      const expectedData = [];
      for (let i = 0; i < count; i++) {
        const textContent = await modelColumnsCount.nth(i).textContent();
        expectedData.push(textContent.trim());
      }

      // Sort this array to get what you expect it to look like post-sorting
      //const expectedSortedData = [...data].sort();
      console.log("Expected sorted data: ", expectedData);

      // Click the sort buttons to sort the data in the interface as per application logic
      await adminTab.getByRole("button", { name: "Category" }).click();
      await adminTab.getByRole("button", { name: "Assistant Name" }).click();

      // Allow time for the UI to apply the sort and reflect changes
      await adminTab.waitForTimeout(2000);

      // Collect data after sorting action for comparison
      count = await modelColumnsCount.count();
      const actualData = [];
      for (let i = 0; i < count; i++) {
        const textContent = await modelColumnsCount.nth(i).textContent();
        actualData.push(textContent.trim());
      }

      // Output collected application data after sort for verification
      console.log("Actual sorted data: ", actualData);

      // Verify that expected and actual arrays match
      expect(actualData).toEqual(expectedData);
    });

    test("Verify pagination,select all and clear all button functionality", async ({
      manageAssistantPage,
      adminTab,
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
      expect(count).toBe(5);
      for (let i = 0; i < count; i++) {
        await expect(checkboxColumn.nth(i)).toBeChecked();
      }

      await manageAssistantPage.clearAllBtn.waitFor({ state: "visible" });
      await manageAssistantPage.clearAllBtn.click();
      await adminTab.waitForTimeout(2000);

      checkboxColumn = adminTab.locator(".divTableRow .divTableCell:nth-of-type(1) input");
      count = await checkboxColumn.count();

      for (let i = 0; i < count; i++) {
        await expect(checkboxColumn.nth(i)).not.toBeChecked();
      }

      await manageAssistantPage.gotoPageTxtBox.waitFor({ state: "visible" });
      await manageAssistantPage.gotoPageTxtBox.fill("3");

      await manageAssistantPage.paginationArrowBtn.click();
      await expect(adminTab.locator("ul.pagination li").nth(4)).toHaveAttribute("class", "page-item active");
    });
  }
);
