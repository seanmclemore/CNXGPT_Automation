import { test } from "../../../fixtures/admin-center.fixture";

/**
 * Ensures the member is present in the team: deletes if exists, adds if missing.
 */
async function ensureMemberPresent(adminTab, adminCenterTeamPage, memberName) {
  const memberCell = adminTab.getByText(memberName, { exact: true });
  const memberVisible = await memberCell.isVisible();
  if (memberVisible) {
    await adminCenterTeamPage.searchAndDeleteSingleTeamMember(memberName);
  }
  await adminCenterTeamPage.addTeamMemberButton();
  await adminCenterTeamPage.addTeamMember([memberName]);
}

/**
 * Edits the member and verifies the role change.
 */
async function editMemberAndVerify(adminCenterTeamPage, adminTab, assert, memberName, rowno, expectedRoleChange) {
  await adminCenterTeamPage.searchSingleTeamMember(memberName);
  await adminCenterTeamPage.editSingleTeamMember();
  const teamUpdate = adminTab.getByText("Team Member Updated");
  await teamUpdate.waitFor({ state: "visible" });
  await assert.assertElementVisible(teamUpdate);
  const actualRoleChange = await adminCenterTeamPage.fetchTableCellData(rowno);
  await assert.assertEquals(expectedRoleChange, actualRoleChange);
}

const memberList = ["Sathyaraj Vadivel", "Jozeph Bautista"];

test.describe(
  "Admin center - Teams -Add Team module",
  { tag: ["@feature=adminCenter-add-teams", "@adminCenterRegression"] },
  async () => {
    const expectedRoleChange = "Admin";

    test.beforeEach(async ({ adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
    });

    test.afterEach(async ({ adminCenterTeamPage, teamAssistantsPage, adminTab }) => {
      await adminTab.reload();
      await teamAssistantsPage.clickOnTeamFromList("IXHE-QA-Test1");
      await adminCenterTeamPage.selectClearCheck();

      for (const memberName of memberList) {
        await ensureMemberPresent(adminTab, adminCenterTeamPage, memberName);
      }
      await adminTab.close();
    });

    test(
      "HGPT 112 - Edit a Team Member",
      { tag: ["@adminCenterSmoke", "@productionSmoke"] },
      async ({ teamAssistantsPage, adminCenterTeamPage, adminTab, assert }) => {
        await teamAssistantsPage.clickOnTeamFromList("IXHE-QA-Test1");
        const rowno = 1;
        const memberName = "Sathyaraj Vadivel";
        await adminCenterTeamPage.selectClearCheck();

        await ensureMemberPresent(adminTab, adminCenterTeamPage, memberName);
        await editMemberAndVerify(adminCenterTeamPage, adminTab, assert, memberName, rowno, expectedRoleChange);
      }
    );
  }
);
