/**
 * @module TeamAssistants
 * @module ManageAssistants
 *
 * This module includes test cases of Creating new assistants and assigning them to teams, also covers scenarios for delete and search assistant.
 *
 * The test suite includes:
 *
 ***Test Cases Covered**: HGPT-540 Search assistant, HGPT-452 and 457 for delete. HGPT-672,HGPT-673, HGPT-674 for assigning assistants to different teams
 *
 * @author Sean Mclemore
 */

import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { PageFactory } from "../../../components/pageFactory";

const randomNum = Math.floor(Math.random() * 1000);
const assistantName = "automation-PA" + randomNum;

test.describe("Create new assistant and assign to teams", () => {
  let loginPage;
  let rightMenu;
  let assert;
  let factory;
  let adminCenterLeftMenu;
  let adminCenterTeamAssistantsPage;
  let header;
  let chatWindow;
  let manageAssistantPage;
  let page;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    factory = new PageFactory(page);
    loginPage = factory.createPage("cnxchatlogin");
    rightMenu = factory.createComponent("rightMenu");
    chatWindow = factory.createComponent("chatWindow");
    adminCenterLeftMenu = factory.createComponent("adminCenterLeftPanel");
    adminCenterTeamAssistantsPage = factory.createPage("teamAssistantPage");
    manageAssistantPage = factory.createPage("manageAssistantPage");
    header = factory.createComponent("header");
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
    assert = new Assertions(page);
  });

  test.afterEach(async () => {
    await manageAssistantPage.deleteAssistant(assistantName);
  });

  const teams = ["Design", "CX", "Engineering"];
  teams.forEach((team) => {
    test(`Assign assistant to team: ${team}`, { tag: ["@feature=integration"] }, async () => {
      await rightMenu.createNewAssistant(assistantName, "test", "test", "CX", "Share only with Team", team);
      await adminCenterLeftMenu.navigateToTeamsAssistantUrl();
      await adminCenterTeamAssistantsPage.clickOnTeamFromList(team);
      await adminCenterTeamAssistantsPage.approveOrRejectAssistants(assistantName, "Approve");
      await loginPage.navigateToLogin();

      await header.selectAssistant(assistantName);
      const isDisplayed = await chatWindow.verifyAssistantNameIsVisible(assistantName);
      await assert.assertTrue(isDisplayed, "Assistant was not found in cnxChat:" + assistantName);
      const selectedTeam = await rightMenu.getSelectedTextTeam();
      await assert.assertEquals(
        selectedTeam,
        team,
        "The selected team doesn't match the expected value" + assistantName
      );
    });
  });
});
