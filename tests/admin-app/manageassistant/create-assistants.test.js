/**
 * @module ManageAssistants
 *
 * This module covers test cases for manage assistant page
 *
 * The test suite includes:
 *
 ***Test Cases Covered**:
 * Create new assistant using private and validate field values
 * Create new assistant using share with team and validate field values *
 * Validate confirmation pop up after create action
 * Delete assistant using private and share with team
 *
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

    test.afterEach(async ({ adminTab, manageAssistantPage }) => {
      await manageAssistantPage.deleteAssistant(assistantName);
      await adminTab.close();
    });

    test("Create new team assistant using manage assistant page", async ({ addAssistantPage }) => {
      assistantFieldsObj.name = assistantName;
      assistantFieldsObj.teams = ["IXHE-QA-Test1", "IXHE-QA-Test2"];
      console.log(assistantFieldsObj);
      await manageAssistantHelper.createNewAssistant(assistantFieldsObj);
      console.log("Validate fields on newly created assistant");
      await manageAssistantHelper.verifyFieldValueOnAssistant(assistantFieldsObj);
      await addAssistantPage.closeBtn.click();
    });

    test(
      "Create new private assistant using manage assistant page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async () => {
        console.log("Create new assistant assistant");
        assistantFieldsObj.name = assistantName;
        assistantFieldsObj.sharedWith = "Private";
        assistantFieldsObj.model = "";
        assistantFieldsObj.teams = "";
        await manageAssistantHelper.createNewAssistant(assistantFieldsObj);
        console.log("Validate fields on newly created assistant");
        await manageAssistantHelper.verifyFieldValueOnAssistant(assistantFieldsObj);
      }
    );
  }
);
