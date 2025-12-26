import { test } from "../../../fixtures/admin-center.fixture";

test.describe("Teams - User Mapping", () => {
  test.beforeEach(async ({ adminCenterLoginPage, adminCenterTeamPage }) => {
    await adminCenterLoginPage.navigateToAdminLogin();
    await adminCenterTeamPage.openUserMappingTab();
  });

  test("IXHS-2380: search user in user mapping", async ({ usersMapping, assert }) => {
    await usersMapping.searchUser("Sathyaraj");

    const rowCount = await usersMapping.getUserRowCount();
    await assert.assertTrue(rowCount > 0, "Expected at least one user row");
  });

  test("IXHS-2381: expand user row and read mapped teams", async ({ usersMapping, assert }) => {
    await usersMapping.searchUser("Sathyaraj");

    await usersMapping.expandUserRow(0);

    const teams = await usersMapping.getMappedTeamsForUser();
    console.log("Mapped teams list:", teams);
    await assert.assertArrayLengthGreaterThan(teams, 0);
  });

  test("IXHS-2383: validate specific team mapping for user", async ({ usersMapping, assert }) => {
    await usersMapping.searchUser("Sathyaraj");

    await usersMapping.expandUserRow(0);

    const teams = await usersMapping.getMappedTeamsForUser();
    await assert.assertArrayContainsAllElements(["IXHE-QA-Test1"], teams);
  });

  test("IXHS-2632: validate specific team mapping for user email", async ({ usersMapping, assert }) => {
    await usersMapping.searchUser("sathyaraj.vadivel@concentrix.com ");

    await usersMapping.expandUserRow(0);

    const teams = await usersMapping.getMappedTeamsForUser();
    await assert.assertArrayContainsAllElements(["IXHE-QA-Test1"], teams);
  });

  test("IXHS-2379: validate user name and email are populated", async ({ usersMapping, assert }) => {
    await usersMapping.searchUser("Sathyaraj");

    const user = await usersMapping.getUserDetailsByRow(0);
    await assert.assertIsTruthy(user.name, "User name should not be empty");
    await assert.assertIsTruthy(user.email, "User email should not be empty");
  });

  test("IXHS-2384: search user with no results displays 'No records to display'", async ({ usersMapping, assert }) => {
    await usersMapping.searchUser("xxx");

    const isVisible = await usersMapping.isNoRecordsMessageVisible(10000);
    await assert.assertTrue(isVisible, "'No records to display' message should be visible");
  });
});
