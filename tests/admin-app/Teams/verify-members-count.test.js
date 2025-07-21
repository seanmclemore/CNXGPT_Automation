/**
 * @module Admin Center - Team -Verify member count
 *
 * This module includes test cases for validating members count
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
import { test } from "../../../fixtures/admin-center.fixture";
const memberName = "Sathyaraj Vadivel";
test.describe(
  "Admin center - Teams -Add new members to a team an verify members count",
  { tag: ["@feature=adminCenter-add-teams", "@adminCenterRegression"] },
  async () => {
    test.beforeEach(async ({ adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
    });

    test.afterEach(async ({ adminCenterTeamPage, teamAssistantsPage, adminTab }) => {
      await adminTab.reload();
      await teamAssistantsPage.clickOnTeamFromList("IXHE-QA-Test1");
      await adminCenterTeamPage.searchAndDeleteSingleTeamMember(memberName);
      await adminTab.close();
    });

    test(
      "HGPT 829,110 - Verify the count of member in Add Team Member",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ adminTab, adminCenterTeamPage, teamAssistantsPage, assert }) => {
        await teamAssistantsPage.clickOnTeamFromList("IXHE-QA-Test1");
        const memberCell = adminTab.getByText(memberName, { exact: true });

        const memberVisible = await memberCell.isVisible();
        if (memberVisible) {
          console.log("Member already exists, removing...");
          await adminCenterTeamPage.searchAndDeleteSingleTeamMember(memberName);
        } else {
          console.log("Member not visible, proceeding to add...");
        }

        // At this point, the member should be gone — proceed with count validation and re-add
        await adminCenterTeamPage.addTeamMemberButton();
        const previousMemberCount = Number(await adminCenterTeamPage.captureTeamMemberCount());
        console.log("PreviousMemberCount:", previousMemberCount);

        await adminCenterTeamPage.addTeamMember([memberName]);
        await adminCenterTeamPage.addTeamMemberButton();

        const updatedMemberCount = Number(await adminCenterTeamPage.captureTeamMemberCount());
        console.log("UpdatedMemberCount:", updatedMemberCount);

        // Optional: if assertion is conditional only when precondition is met
        if (!memberVisible) {
          await assert.assertEquals(updatedMemberCount, previousMemberCount - 1);
        }
      }
    );
  }
);
