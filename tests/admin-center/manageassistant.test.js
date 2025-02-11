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
import { expect, test } from "@playwright/test";
import { PageFactory } from "../../components/pageFactory";
import { ManageAssistantHelper } from "../../utils/manage-assistant-helper";
import { Assertions } from "../../utils/assertions";

test.describe(
  "Check manage assistant functionality",
  { tag: ["@feature=adminCenter-manage-assistants", "@adminCenterRegression"] },
  () => {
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
    let assert;

    test.beforeEach(async ({ page: p }) => {
      page = p;
      factory = new PageFactory(page);
      adminLoginPage = factory.createPage("adminCenterlogin");

      adminCenterLeftMenu = factory.createComponent("adminCenterLeftPanel");
      manageAssistantPage = factory.createPage("manageAssistantPage");
      assert = new Assertions(page);

      manageAssistantHelper = new ManageAssistantHelper(page);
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

      console.log("navigate to admin portal amanage assistant page");
      // @ts-ignore
      await adminCenterLeftMenu.navigateToManageAssistantsUrl();

      console.log("Added this line to load org database fully before doing any action on manage assistant page");
      await page.reload();
    });

    test.afterEach(async () => {
      await page.close();
    });

    test("Create new team assistant using manage assistant page", async () => {
      assistantFieldsObj.name = assistantName;
      assistantFieldsObj.teams = ["CNX", "Engineering"];
      console.log(assistantFieldsObj);
      await manageAssistantHelper.createNewAssistant(assistantFieldsObj);

      console.log("Validate fields on newly created assistant");
      await manageAssistantHelper.verifyFieldValueOnAssistant(assistantFieldsObj);

      await manageAssistantPage.addAssistantBtn.click();
      await manageAssistantPage.addAssistant(assistantFieldsObj);
      await page.locator("role=alert").waitFor({ state: "visible" });
      await expect(page.locator("role=alert")).toHaveText(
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
        assistantFieldsObj.model = "gpt-4o-mini";
        assistantFieldsObj.teams = "";
        await manageAssistantHelper.createNewAssistant(assistantFieldsObj);

        console.log("Validate fields on newly created assistant");
        await manageAssistantHelper.verifyFieldValueOnAssistant(assistantFieldsObj);
      }
    );

    test("Update existing assistant using manage assistant page", async () => {
      console.log("Fetch first assistant name from the list");
      const assistName = await page
        .locator(".divTableRow:nth-of-type(1) div.divTableCell:nth-of-type(2)")
        .textContent();
      console.log("Assistant name " + assistName);
      assistantFieldsObj.name = assistName;
      assistantFieldsObj.description = "testupdated";
      assistantFieldsObj.instruction = "updated instruction";
      assistantFieldsObj.model = "gpt-4o-mini";
      assistantFieldsObj.category = "";
      assistantFieldsObj.sharedWith = "";
      assistantFieldsObj.teams = "";
      assistantFieldsObj.ownerName = "";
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
      const isOwnerDisplayed = await page.locator("div.modal-content div.mb-3 div.scroll-div").first().isVisible();
      if (!isOwnerDisplayed) {
        await page.locator("form").filter({ hasText: "Assistant Name Category" }).getByRole("textbox").nth(4).click();
        await page
          .locator("form")
          .filter({ hasText: "Assistant Name Category" })
          .getByRole("textbox")
          .nth(4)
          .fill("sum");

        await page.getByLabel("Sumit Agrawal").check();
      }

      console.log("Click on Update button");
      await addAssistantPage.UpdateBtn.waitFor({ state: "visible" });
      await addAssistantPage.UpdateBtn.click();
      await manageAssistantHelper.verifyFieldValueOnAssistant(assistantFieldsObj);
    });

    test("Verify confirmation pop up on delete action", async () => {
      console.log("Click on delete assistant link");
      await page.locator(".divTableRow  i.fa-trash").nth(4).click();
      await assert.assertElementVisible(page.locator(".modal-dialog button.btn.btn-secondary"));
      await assert.assertElementVisible(manageAssistantPage.removeAssistantconfirmationBtn);
      await assert.assertElementVisible(page.locator("button.btn-close"));
      await assert.assertElementContainsText(
        page.locator(".modal-body p"),
        "Are you sure you want to remove this assistant?"
      );
      await page.locator(".modal-dialog button.btn.btn-secondary").click();
    });

    const searchKeywords = [
      { name: "CX", index: 3 },
      { name: "gpt-4o-mini", index: 4 },
      { name: "Sumit Agrawal", index: 5 },
      { name: "Private", index: 6 },
      { name: "CNX, Engineering", index: 7 },
    ];
    searchKeywords.forEach((keyword) => {
      test(`Verify filtering assistant functionality: ${keyword.name}`, async () => {
        console.log("navigate to admin portal amanage assistant page");
        await manageAssistantPage.selectAllBtn.waitFor({ state: "visible" });
        await manageAssistantPage.selectAllBtn.click();
        await manageAssistantPage.showHideBtn.click();
        await page.locator("table td input[id*='TeamsDisplay']").waitFor({ state: "visible" });

        for (const value of ["TeamsDisplay", "OwnersDisplay", "SharedWith"]) {
          try {
            const inputLocator = page.locator(`input[id$='${value}']`);
            await inputLocator.waitFor();
            await inputLocator.check();
          } catch (error) {
            console.error(`Failed to check input with id ending in '${value}':`, error);
          }
        }

        await page.getByRole("button", { name: "Ok" }).click();
        await manageAssistantPage.searchAssistant(keyword.name);
        const rows = page.locator(`.divTableRow .divTableCell:nth-of-type(${keyword.index})`);
        const count = await rows.count();
        console.log(count);
        for (let i = 0; i < count; i++) {
          await expect(rows.nth(i)).toHaveText(keyword.name);
        }
      });
    });

    test("Verify bulk operation functionality on manage assistant page", async () => {
      await manageAssistantPage.itemsPerPage.waitFor({ state: "visible" });
      await manageAssistantPage.itemsPerPage.fill("2");
      await manageAssistantPage.paginationArrowBtn.click();

      await manageAssistantPage.selectAllBtn.click();

      await manageAssistantPage.bulkModelUpdateBtn.click();
      await page.locator("#modelSelect").selectOption("gpt-4o-mini");
      await page.getByRole("button", { name: "Assign Model" }).click();

      const modelColumnsCount = page.locator(".divTableRow .divTableCell:nth-of-type(4)");
      const count = await modelColumnsCount.count();
      for (let i = 0; i < count; i++) {
        await expect(modelColumnsCount.nth(i)).toHaveText("gpt-4o-mini");
      }
    });

    test("Verify bulk delete functionality on manage assistant page", async () => {
      console.log("Create two new assistant");
      for (let i = 1; i < 3; i++) {
        assistantFieldsObj.name = assistantName.concat("temp") + i;
        console.log("Assistant name: " + assistantFieldsObj.name);
        assistantFieldsObj.teams = ["CNX", "Engineering"];
        console.log(assistantFieldsObj);
        await manageAssistantHelper.createNewAssistant(assistantFieldsObj);
      }

      console.log("Search for the assistant using search box");
      await manageAssistantPage.searchAssistant("temp");

      await manageAssistantPage.selectAllBtn.waitFor({ state: "visible" });
      await manageAssistantPage.selectAllBtn.click();

      console.log("Click on edit assistant link");
      await page.locator(".divTableRow  i.fa-trash").nth(1).click();

      console.log("validate delete confirmation message on pop up");
      await manageAssistantPage.removeAssistantconfirmationBtn.waitFor({ state: "visible" });
      await assert.assertElementContainsText(page.locator(".modal-body p"), "assistants will be deleted.");
      console.log("Click on Remove button");
      await manageAssistantPage.removeAssistantconfirmationBtn.click();

      await page.waitForLoadState("domcontentloaded");
      await page.waitForTimeout(4000);

      console.log("Verify assistant are no more exist on the table");
      await manageAssistantPage.searchAssistant("temp");
      await expect(page.locator("form span").nth(2)).toHaveText("0");
    });

    test("Verify column sort functionality on manage assistant page", async () => {
      await manageAssistantPage.itemsPerPage.waitFor({ state: "visible" });
      await manageAssistantPage.itemsPerPage.fill("10");
      await manageAssistantPage.paginationArrowBtn.click();
      await page.waitForTimeout(4000);
      let modelColumnsCount = page.locator(".divTableRow .divTableCell:nth-of-type(2)");
      let count = await modelColumnsCount.count();
      const data = [];
      for (let i = 0; i < count; i++) {
        data.push(await modelColumnsCount.nth(i).textContent());
      }
      data.sort();
      console.log("data: " + data);
      await page.getByRole("button", { name: "Category" }).click();
      await page.getByRole("button", { name: "Assistant Name" }).click();
      await page.waitForTimeout(2000);
      modelColumnsCount = page.locator(".divTableRow .divTableCell:nth-of-type(2)");
      count = await modelColumnsCount.count();
      const actualData = [];
      for (let i = 0; i < count; i++) {
        actualData.push(await modelColumnsCount.nth(i).textContent());
      }
      console.log("actualData: " + actualData);
      expect(data).toEqual(actualData);
    });

    test("Verify pagination,select all and clear all button functionality", async () => {
      await manageAssistantPage.itemsPerPage.waitFor({ state: "visible" });
      await manageAssistantPage.itemsPerPage.fill("5");
      await manageAssistantPage.paginationArrowBtn.click();
      await page.waitForTimeout(2000);

      await manageAssistantPage.selectAllBtn.waitFor({ state: "visible" });
      await manageAssistantPage.selectAllBtn.click();
      await page.waitForTimeout(2000);

      let checkboxColumn = page.locator(".divTableRow .divTableCell:nth-of-type(1) input");
      let count = await checkboxColumn.count();
      expect(count).toBe(5);
      for (let i = 0; i < count; i++) {
        await expect(checkboxColumn.nth(i)).toBeChecked();
      }

      await manageAssistantPage.clearAllBtn.waitFor({ state: "visible" });
      await manageAssistantPage.clearAllBtn.click();
      await page.waitForTimeout(2000);

      checkboxColumn = page.locator(".divTableRow .divTableCell:nth-of-type(1) input");
      count = await checkboxColumn.count();

      for (let i = 0; i < count; i++) {
        await expect(checkboxColumn.nth(i)).not.toBeChecked();
      }

      await manageAssistantPage.gotoPageTxtBox.waitFor({ state: "visible" });
      await manageAssistantPage.gotoPageTxtBox.fill("3");

      await manageAssistantPage.paginationArrowBtn.click();
      await expect(page.locator("ul.pagination li").nth(4)).toHaveAttribute("class", "page-item active");
    });
  }
);
