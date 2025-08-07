//@ts-check
/**
 * @module Manage Assistants page 
 *
 * This module covers integration test cases for manage assistant page
 *
 * The test suite includes:
 *
 ***Test Cases Covered**:
 * Create new private assistant and validate its showing in the cnxgpt app
 *Create new team assistant and validate its showing in the cnxgpt app

 * @author Sumit Agrawal
 */

import { test } from "@playwright/test";
import { PageFactory } from "../../../components/pageFactory";
import { ManageAssistantHelper } from "../../../utils/manage-assistant-helper";
import { Assertions } from "../../../utils/assertions";

test.describe(
  "Create assistant using manage assistant page and verify in cnxgpt app",
  { tag: "@cnxchatIntegration" },
  () => {
    let adminLoginPage;
    let assert;
    let factory;
    let adminCenterLeftMenu;
    let randomNum;
    let manageAssistantPage;
    let page;
    let assistantName;
    let manageAssistantHelper;
    let assistantFieldsObj;
    let loginPage;
    let header;
    let chatWindow;

    const assistantTest = [
      {
        sharedWith: "Share only with Team",
        teams: ["Engineering"],
        model: "gpt-4o-mini",
      },
      {
        sharedWith: "Private",
        teams: "",
        model: "gpt-4o",
      },
    ];

    test.beforeEach(async ({ page: p }) => {
      page = p;
      factory = new PageFactory(page);
      adminLoginPage = factory.createPage("adminCenterlogin");

      adminCenterLeftMenu = factory.createComponent("adminCenterLeftPanel");
      manageAssistantPage = factory.createPage("manageAssistantPage");
      chatWindow = factory.createComponent("chatWindow");
      header = factory.createComponent("header");
      loginPage = factory.createPage("cnxchatlogin");
      manageAssistantHelper = new ManageAssistantHelper(page);
      assert = new Assertions(page);
      assistantFieldsObj = {
        name: "",
        category: "CX",
        description: "test",
        instruction: "test",
        model: "gpt-4o",
        ownerSearchKeyword: "sea",
        ownerName: "sean mclemore",
        sharedWith: "Share only with Team",
        teams: ["CNX"],
      };

      randomNum = Math.floor(Math.random() * 1000);
      assistantName = "automation" + randomNum;
      console.log("Assistant name: " + assistantName);
      console.log("Navigate to admin center login page");
      // @ts-ignore
      await adminLoginPage.navigateToAdminLogin();
    });

    test.afterEach(async () => {
      await manageAssistantPage.deleteAssistant(assistantName);
      await page.close();
    });

    assistantTest.forEach((assistantData) => {
      test(
        `Create ${assistantData.sharedWith} assistant using manage assistant page and verify it in the cnxgpt app`,
        { tag: ["@feature=integration"] },
        async () => {
          console.log("navigate to admin portal manage assistant page");
          await adminCenterLeftMenu.navigateToManageAssistantsUrl();
          assistantFieldsObj.name = assistantName;
          assistantFieldsObj.model = assistantData.model;
          assistantFieldsObj.sharedWith = assistantData.sharedWith;
          assistantFieldsObj.teams = assistantData.teams;
          console.log(assistantFieldsObj);
          await manageAssistantHelper.createNewAssistant(assistantFieldsObj);

          console.log("Login to the cnxgpt application");
          await loginPage.navigateToLogin();
          await loginPage.tryClickSignInButton();

          console.log("Verify assistant in the dropdown");
          await header.selectAssistant(assistantName);
          const isDisplayed = await chatWindow.verifyAssistantNameIsVisible(assistantName);
          await assert.assertTrue(isDisplayed, "Assistant was not found in cnxChat:" + assistantName);
        }
      );
    });
  }
);
