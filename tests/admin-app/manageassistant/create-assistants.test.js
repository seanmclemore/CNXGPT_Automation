import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Check manage assistant functionality",
  { tag: ["@feature=adminCenter-manage-assistants", "@adminCenterRegression"] },
  () => {
    let randomNum;
    let assistantName;

    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
      randomNum = Math.floor(Math.random() * 1000000);
      assistantName = "automation" + randomNum;
      console.log("Assistant name: " + assistantName);

      console.log("Navigate to admin center login page");
      await adminCenterLoginPage.navigateToAdminLogin();

      console.log("Navigate to admin portal manage assistant page");
      await adminCenterLeftPanel.clickOnManageAssistantMenu();
    });

    test.afterEach(async ({ manageAssistantPage }) => {
      console.log("Deleting created assistant");
      await manageAssistantPage.deleteAssistant(assistantName);
    });

    test("Create new team assistant using manage assistant page", async ({ manageAssistantPage, addAssistants }) => {
      const assistantFieldsObj = {
        name: assistantName,
        category: "CX",
        description: "test",
        instruction: "test",
        sharedWith: "Share only with Team",
        teams: ["IXHE-QA-Test1", "IXHE-QA-Test2"],
      };

      await manageAssistantPage.openAddAssistant();

      await addAssistants.addAssistant(assistantFieldsObj);

      await manageAssistantPage.verifyAssistantFields(
        assistantFieldsObj.name,
        assistantFieldsObj.description,
        assistantFieldsObj.instruction
      );
    });

    test(
      "IXHS-2015: Create new private assistant using manage assistant page",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ manageAssistantPage, addAssistants }) => {
        const assistantFieldsObj = {
          name: assistantName,
          category: "CX",
          description: "test",
          instruction: "test",
          sharedWith: "Private",
        };

        await manageAssistantPage.openAddAssistant();

        await addAssistants.addAssistant(assistantFieldsObj);

        await manageAssistantPage.verifyAssistantFields(
          assistantFieldsObj.name,
          assistantFieldsObj.description,
          assistantFieldsObj.instruction
        );
      }
    );
  }
);
