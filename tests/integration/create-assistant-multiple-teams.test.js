/**
 * @module TeamAssistants
 * @module ManageAssistants
 *
 * This module includes test cases of Creating new assistants and assigning them to teams, also covers scenarios for delete and search assistant.
 *
 * The test suite includes:
 *
 ***Test Cases Covered**: HGPT-152 Access Admin center and approve a new assistant for more than one team
 *
 */

import { test } from "@playwright/test";
import { Assertions } from "../../utils/assertions";
import { PageFactory } from "../../components/pageFactory";
import { clickAdminCenterFromProfile } from "../../utils/admin-center-helper";

const assistantName = "automation-" + Date.now();

test.describe("Create new assistant and assign to teams @integration", () => {
  let loginPage;
  let rightMenu;
  let assert;
  let factory;
  let adminCenterLeftMenu;
  let header;
  let chatWindow;
  let manageAssistantPage;
  let page;
  let adminCenterPage;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    factory = new PageFactory(page);
    loginPage = factory.createPage("cnxchatlogin");
    rightMenu = factory.createComponent("rightMenu");
    chatWindow = factory.createComponent("chatWindow");
    manageAssistantPage = factory.createPage("manageAssistantPage");
    header = factory.createComponent("header");
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
    assert = new Assertions(page);
  });

  const testCases = [
    { description: "One Team", teams: ["QAAssistantTest"] },
    { description: "Two Teams", teams: ["Engineering", "QAAssistantTest"] },
    { description: "Three Teams", teams: ["Engineering", "QAAssistantTest", "QATestTEAM"] },
  ];

  testCases.forEach(({ description, teams }) => {
    test(`Assign assistant to ${description}.`, { tag: ["@integration", "@integrationCnxAdminCenter"] }, async () => {
      // Create a new assistant
      await rightMenu.createNewAssistant(assistantName, "test", "test", "CX", "Share only with Team", teams);

      // Navigate to the Admin Center
      adminCenterPage = await clickAdminCenterFromProfile(page);

      const adminFactory = new PageFactory(adminCenterPage);
      const teamAssistantsPage = adminFactory.createPage("teamAssistantPage");
      adminCenterLeftMenu = adminFactory.createComponent("adminCenterLeftPanel");

      // Approve assistants for each team
      for (const team of teams) {
        await adminCenterLeftMenu.clickOnteamAssistantMenu();
        await teamAssistantsPage.clickOnTeamFromList(team);
        await teamAssistantsPage.approveOrRejectAssistants(assistantName, "Approve", true);
      }

      // Verify the assistant is displayed in the chat window
      await page.bringToFront();
      await header.selectAssistant(assistantName);
      const isDisplayed = await chatWindow.verifyAssistantNameIsVisible(assistantName);
      await assert.assertTrue(isDisplayed, "Assistant was not found in cnxChat:" + assistantName);

      // Verify the selected team matches the expected values
      const selectedTeam = await rightMenu.getSelectedTextTeam();
      for (const team of teams) {
        await assert.assertTextToContain(
          selectedTeam,
          team,
          "The selected team doesn't match the expected value for assistant:" + assistantName
        );
      }
    });
  });

  test.afterEach(async () => {
    await manageAssistantPage.deleteAssistant(assistantName);
  });
});
