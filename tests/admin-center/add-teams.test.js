/**
 * @module Admin Center - Team -Add Team
 *
 * This module includes test cases of Add , Rename and Delete team
 *
 * The test suite includes:
 *
 * 1. **Setup**: Initializes a session, pages and components before each test.
 *
 * 2. **Test Cases Covered**:
 *    - **Team**: checks whether user is able to add , rename and delete team functionalities
 *
 * @author Lalitha
 */

import { test } from "@playwright/test";
import { PageFactory } from "../../components/pageFactory";
import { Assertions } from "../../utils/assertions";
import { validateToastAlertMessage } from "../../utils/e-alerts-helper";

test.describe("Admin center - Teams -Add Team module @adminCenterRegression", async () => {
  let page;
  let adminCenterloginPage;
  let adminCenterTeamPage;
  let factory;
  let assert;
  const randomNum = Math.floor(Math.random() * 1000);
  const teamName = `QA-NewTeam${randomNum}`;
  const renameTeam = `QA-RenameTeam${randomNum}`;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    factory = new PageFactory(page);
    adminCenterloginPage = factory.createPage("adminCenterlogin");
    adminCenterTeamPage = factory.createPage("adminCenterTeams");
    assert = new Assertions(page);

    await adminCenterloginPage.navigateToAdminLogin();

    //Precondition - Add Team
    await adminCenterTeamPage.addTeam(teamName);
    const teamVerify = await validateToastAlertMessage(page, teamName + " created.");
    await assert.assertTrue(teamVerify);
    await page.reload();
    const teamIsVisible = page.getByText(teamName, { exact: true });
    await assert.assertElementVisible(teamIsVisible);
  });

  test.afterEach(async () => {
    //Precondition - Delete Team
    await adminCenterTeamPage.deleteTeam(renameTeam);
    const validationMsg = renameTeam + " was deleted.";
    const deleteNotification = await validateToastAlertMessage(page, validationMsg);
    await assert.assertTrue(deleteNotification);

    const teamNotVisible = page.getByText(renameTeam, { exact: true });
    await assert.assertElementNotVisible(teamNotVisible);
    await page.close();
  });

  test("HGPT 110- Rename team", async () => {
    await adminCenterTeamPage.editTeam(teamName, renameTeam);
    const validationMsg = "Team " + renameTeam + " renamed.";
    const teamRenameVerify = await validateToastAlertMessage(page, validationMsg);
    await assert.assertTrue(teamRenameVerify);
    const teamRenameIsVisible = page.getByText(renameTeam, { exact: true });
    await assert.assertElementVisible(teamRenameIsVisible);
  });
});
