import { test } from "../../../fixtures/cnxgpt-admin-integration.fixture";
import { ManageAssistantHelper } from "../../../utils/manage-assistant-helper";
import { Assertions } from "../../../utils/assertions";

test.describe(
  "Create assistant using manage assistant page and verify in cnxgpt app",
  { tag: "@cnxchatIntegration" },
  () => {
    const assistantTest = [
      {
        sharedWith: "Share only with Team",
        teams: ["Engineering"],
        model: "gpt-4o-mini",
      },
      {
        sharedWith: "Private",
        teams: "",
        model: "gpt-5.4",
      },
    ];

    let assert;
    let manageAssistantHelper;
    let assistantFieldsObj;
    let assistantName;
    let randomNum;

    test.beforeEach(async ({ adminCenterLoginPage, page }) => {
      assert = new Assertions(page);
      manageAssistantHelper = new ManageAssistantHelper(page);

      assistantFieldsObj = {
        name: "",
        category: "CX",
        description: "test",
        instruction: "test",
        model: "gpt-5.4",
        ownerSearchKeyword: "sea",
        ownerName: "sean mclemore",
        sharedWith: "Share only with Team",
        teams: ["CNX"],
      };

      randomNum = Math.floor(Math.random() * 1000000);
      assistantName = "automation" + randomNum;

      console.log("Assistant name: " + assistantName);
      console.log("Navigate to admin center login page");

      await adminCenterLoginPage.navigateToAdminLogin();
    });

    test.afterEach(async ({ manageAssistantPage, page }) => {
      await manageAssistantPage.deleteAssistant(assistantName);
      await page.close();
    });

    assistantTest.forEach((assistantData) => {
      test(
        `Create ${assistantData.sharedWith} assistant using manage assistant page and verify it in the cnxgpt app`,
        { tag: ["@feature=integration"] },
        async ({ adminCenterLeftMenu, loginPage, chatWindow, assistantLibrary, page }) => {
          console.log("Navigate to admin portal manage assistant page");
          await adminCenterLeftMenu.clickOnManageAssistantMenu();

          assistantFieldsObj.name = assistantName;
          assistantFieldsObj.sharedWith = assistantData.sharedWith;
          assistantFieldsObj.teams = assistantData.teams;

          console.log("Assistant fields:", assistantFieldsObj);
          await manageAssistantHelper.createNewAssistant(assistantFieldsObj);

          console.log("Login to the cnxgpt application");
          await loginPage.navigateToLogin();
          await loginPage.tryClickSignInButton();

          console.log("Verify assistant in the dropdown");
          await page.reload();
          await assistantLibrary.searchAssistant(assistantName);
          const isDisplayed = await chatWindow.verifyAssistantNameIsVisible(assistantName);
          await assert.assertTrue(isDisplayed, "Assistant was not found in cnxChat:" + assistantName);
        }
      );
    });
  }
);
