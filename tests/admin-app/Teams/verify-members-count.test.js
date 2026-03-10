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
const memberName = "Praveen Sambu";

/**
 * Ensures the member is absent from the team.
 */
async function ensureMemberAbsent(adminTab, adminCenterTeamPage, memberName) {
  const memberCell = adminTab.getByText(memberName, { exact: true });
  const memberVisible = await memberCell.isVisible();
  if (memberVisible) {
    await adminCenterTeamPage.searchAndDeleteSingleTeamMember(memberName);
  }
  return memberVisible;
}

test.describe(
  "Admin center - Teams -Add new members to a team an verify members count",
  { tag: ["@feature=adminCenter-add-teams", "@adminCenterRegression"] },
  async () => {
    test.describe.configure({ mode: "serial" });

    test.beforeEach(async ({ adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
    });

    test.afterEach(async ({ adminCenterTeamPage, adminTab }) => {
      await adminTab.reload();
      await adminCenterTeamPage.selectNewTeamName("IXHE-QA-Test1");
      await adminCenterTeamPage.searchAndDeleteSingleTeamMember(memberName);
    });

    test(
      "IXHS-829,110 - Verify the count of member in Add Team Member",
      { tag: ["@productionSmoke"] },
      async ({ adminTab, adminCenterTeamPage, teamAssistantsPage, assert }) => {
        await teamAssistantsPage.clickOnTeamFromList("IXHE-QA-Test1");
        const memberWasPresent = await ensureMemberAbsent(adminTab, adminCenterTeamPage, memberName);

        await adminCenterTeamPage.addTeamMemberButton();
        const previousMemberCount = Number(await adminCenterTeamPage.captureTeamMemberCount());
        console.log("PreviousMemberCount:", previousMemberCount);
        await adminCenterTeamPage.addTeamMember([memberName]);
        await adminCenterTeamPage.addTeamMemberButton();

        const updatedMemberCount = Number(await adminCenterTeamPage.captureTeamMemberCount());
        console.log("UpdatedMemberCount:", updatedMemberCount);

        if (!memberWasPresent) {
          await assert.assertEquals(updatedMemberCount, previousMemberCount - 1);
        }
      }
    );
  }
);
