import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Check manage assistant functionality",
  { tag: ["@feature=adminCenter-manage-assistants", "@adminCenterRegression"] },
  () => {
    let randomNum;
    let assistantName;
    let assistantFieldsObj;

    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
      randomNum = Math.floor(Math.random() * 1000);
      assistantName = "automation" + randomNum;
      console.log("Assistant name: " + assistantName);

      console.log("Navigate to admin center login page");
      await adminCenterLoginPage.navigateToAdminLogin();

      console.log("Navigate to admin portal manage assistant page");
      await adminCenterLeftPanel.clickOnManageAssistantMenu();
    });

    test.afterEach(async ({ adminTab, manageAssistantPage }) => {
      console.log("Deleting created assistant");
      await manageAssistantPage.deleteAssistant(assistantName);
      await adminTab.close();
    });

    test("Create new team assistant using manage assistant page", async ({ manageAssistantPage }) => {
      assistantFieldsObj = {
        name: assistantName,
        category: "CX",
        description: "test",
        instruction: "test",
        model: "gpt-4o",
        sharedWith: "Share only with Team",
        teams: ["IXHE-QA-Test1", "IXHE-QA-Test2"],
      };

      console.log("Creating new team assistant");
      await manageAssistantPage.addAssistant(
        assistantFieldsObj.name,
        assistantFieldsObj.category,
        assistantFieldsObj.description,
        assistantFieldsObj.instruction,
        assistantFieldsObj.model,
        assistantFieldsObj.sharedWith,
        assistantFieldsObj.teams
      );

      console.log("Validate fields on newly created assistant");
      await manageAssistantPage.verifyAssistantFields(
        assistantFieldsObj.name,
        assistantFieldsObj.description,
        assistantFieldsObj.instruction
      );
    });

    test(
      "IXHS-2015: Create new private assistant using manage assistant page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ manageAssistantPage }) => {
        assistantFieldsObj = {
          name: assistantName,
          category: "CX",
          description: "test",
          instruction: "test",
          model: "",
          sharedWith: "Private",
          teams: [],
        };

        console.log("Creating new private assistant");
        await manageAssistantPage.addAssistant(
          assistantFieldsObj.name,
          assistantFieldsObj.category,
          assistantFieldsObj.description,
          assistantFieldsObj.instruction,
          assistantFieldsObj.model,
          assistantFieldsObj.sharedWith,
          assistantFieldsObj.teams
        );

        console.log("Validate fields on newly created assistant");
        await manageAssistantPage.verifyAssistantFields(
          assistantFieldsObj.name,
          assistantFieldsObj.description,
          assistantFieldsObj.instruction
        );
      }
    );
  }
);
