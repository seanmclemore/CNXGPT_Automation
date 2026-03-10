/**
 * @module Admin Center - Team - Add Team Member
 *
 * This module includes test cases of Add , Rename and Delete team member. In addition to this it also validates some page icons are visible.
 *
 * The test suite includes:
 *
 * Covers: IXHS-1167, IXHS-1166, IXHS-1160, IXHS-1159 & user story IXHS-1149
 *
 * @author Sean Mclemore
 */

import { test } from "../../../fixtures/admin-center.fixture.js";

test.describe(
  "Admin center - Teams - Add Team Member module",
  { tag: ["@feature=adminCenter-add-teams", "@adminCenterRegression"] },
  async () => {
    test.describe.configure({ mode: "serial" });

    //const randomNum = Math.floor(Math.random() * 1000);
    //const teamName = `QA-NewTeam${randomNum}`;
    //const teamMembers = ["Denise Sosa"];

    // Helper: Verify the styles of a button against expected styles.
    const verifyButtonStyles = async (locator, expectedStyles, assert) => {
      const backgroundColor = await locator.evaluate((element) => window.getComputedStyle(element).backgroundColor);
      const color = await locator.evaluate((element) => window.getComputedStyle(element).color);
      const fontSize = await locator.evaluate((element) => window.getComputedStyle(element).fontSize);
      await assert.assertEquals(backgroundColor, expectedStyles.backgroundColor);
      await assert.assertEquals(color, expectedStyles.color);
      await assert.assertEquals(fontSize, expectedStyles.fontSize);
    };

    // Helper: Verify that the pen and trash icons are visible.
    const verifyAcceptRejectIcons = async (penIcon, trashIcon) => {
      console.log("Verifying pen and trash icons are visible...");
      const penIconVisible = await penIcon.isVisible();
      const trashIconVisible = await trashIcon.isVisible();
      console.log("Pen Icon Visible:", penIconVisible);
      console.log("Trash Icon Visible:", trashIconVisible);
      return {
        penIcon: penIconVisible,
        trashIcon: trashIconVisible,
      };
    };
    test.beforeEach(async ({ adminTab, adminCenterLoginPage }) => {
      const pagesBefore = await adminTab.context().pages();
      console.log("Pages before test:", pagesBefore.length);
      await adminCenterLoginPage.navigateToAdminLogin();
      // await adminCenterTeamPage.addTeam(teamName);
      // const teamVerify = adminTab.locator("text=Team " + teamName + " created.");
      // await assert.assertElementVisible(teamVerify);
      // await adminTab.reload();
      // const teamIsVisible = adminTab.getByText(teamName, { exact: true });
      // await assert.assertElementVisible(teamIsVisible);
      // console.log("Added team Test passed");
      // await adminCenterTeamPage.selectNewTeamName(teamName);
      // await adminCenterTeamPage.addTeamMemberButton();
      // await adminCenterTeamPage.addTeamMember(teamMembers);
      // const isUserEmailVisible = await adminCenterTeamPage.findUserEmail(teamMembers);
      // await assert.assertTrue(isUserEmailVisible);
    });

    test.afterEach(async () => {
      //await adminCenterTeamPage.deleteTeam(teamName);
    });
    //}

    test(
      "IXHS-1149  IXHS-1167- teams page icons validation",
      { tag: ["@adminCenterSmoke"] },
      async ({ teamAssistantsPage, adminTab, assert }) => {
        await teamAssistantsPage.clickOnTeamFromList("IXHE-QA-Test1");
        const searchIcon = adminTab.locator("button.btn.rounded-circle").first();
        const nextIcon = adminTab.locator("button.btn.rounded-circle").last();

        const expectedStyles = {
          backgroundColor: "rgb(37, 226, 204)", // #25e2cc in rgb
          color: "rgb(0, 61, 91)", // #003d5b in rgb
          fontSize: "16px", // Font size
        };

        await verifyButtonStyles(searchIcon, expectedStyles, assert);
        await verifyButtonStyles(nextIcon, expectedStyles, assert);

        const penIcon = adminTab.locator("i.fa-regular.fa-pen-to-square.icon-small").first();
        const trashIcon = adminTab.locator("i.fa-solid.fa-trash.icon-small").first();
        const visibilityStatus = await verifyAcceptRejectIcons(penIcon, trashIcon);
        await assert.assertTrue(visibilityStatus.penIcon);
        await assert.assertTrue(visibilityStatus.trashIcon);
      }
    );
  }
);
