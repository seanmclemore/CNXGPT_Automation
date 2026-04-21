/**
 * @module Admin Center - Teams - User Mapping
 *
 * Verifies the User Mapping tab in Admin Center Teams page — searching users,
 * expanding rows to view mapped teams, and edge cases (no results, no teams).
 *
 * Automation Story: IXHS-6585
 *
 * Test Cases Covered:
 *  - IXHS-2380: search user in user mapping
 *  - IXHS-2381: expand user row and read mapped teams
 *  - IXHS-2383: validate specific team mapping for user
 *  - IXHS-2632: validate specific team mapping for user email
 *  - IXHS-2379: validate user name and email are populated
 *  - IXHS-2384: search user with no results displays 'No records to display'
 *  - IXHS-2385: verify user found but belonging to no teams is indicated clearly
 */
import { test } from "../../../fixtures/admin-center.fixture";

test.describe("Teams - User Mapping", { tag: ["@adminCenterRegression", "@feature=adminCenter-add-teams"] }, () => {
  test.beforeEach(async ({ adminCenterLoginPage, adminCenterTeamPage }) => {
    await adminCenterLoginPage.navigateToAdminLogin("Concentrix");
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

  test(
    "IXHS-2385: verify user found but belonging to no teams is indicated clearly",
    { tag: ["@IXHS-6585"] },
    async ({ adminCenterLeftPanel, adminCenterTeamPage, usersMapping, assert }) => {
      // Step 1: Navigate to Teams and pick a user from the unassigned list.
      // Unassigned users have no team memberships by definition — ideal candidates.
      // page.reload() is required here — beforeEach left us on the User Mapping tab and
      // Blazor preserves tab state across SPA navigation, so clickOnteamMenu() alone keeps
      // User Mapping active. A full page reload resets the component and shows the default
      // Teams view where the "View Unassigned Users" button lives.
      await adminCenterLeftPanel.clickOnteamMenu();
      await adminCenterTeamPage.page.reload();
      await adminCenterTeamPage.clickViewUnassigned();

      const unassignedCount = await adminCenterTeamPage.getUnassignedUserCount();
      if (unassignedCount === 0) {
        console.log("ℹ️ IXHS-2385: No unassigned users in this environment — skipping");
        test.skip(true, "No unassigned users available in this environment.");
        return;
      }

      // Read the first unassigned user's display name and derive first name for search
      const firstUserLink = adminCenterTeamPage.page.getByTestId("unassigned-username-link-0");
      const fullName = (await firstUserLink.textContent())?.trim() ?? "";
      const firstName = fullName.split(" ")[0];
      console.log(`IXHS-2385: using first unassigned user "${fullName}" → searching by first name "${firstName}"`);

      // Step 2: Return to the main Teams view, then switch to User Mapping tab and search
      await adminCenterTeamPage.clickViewTeams();
      await adminCenterTeamPage.openUserMappingTab();
      await usersMapping.searchUser(firstName);

      const rowCount = await usersMapping.getUserRowCount();
      if (rowCount === 0) {
        console.log(`ℹ️ IXHS-2385: no results for "${firstName}" in User Mapping — environment data mismatch`);
        test.skip(true, `User "${firstName}" not found in User Mapping. Environment data mismatch.`);
        return;
      }

      // Step 3: Expand the row — use direct expand since the user has no teams
      // (expandUserRow waits for team-selection elements that never appear for 0-team users)
      await usersMapping.expandFirstUserRowDirect();

      const noTeamsMessage = usersMapping.getInnerNoTeamsMessage();
      await noTeamsMessage.waitFor({ state: "visible", timeout: 10000 });
      await assert.assertElementVisible(noTeamsMessage);

      console.log(`✅ IXHS-2385: 'No records to display' shown for unassigned user "${fullName}"`);
    }
  );

  test(
    "IXHS-2382: Each team name in User Mapping result is clickable and navigates to team detail",
    { tag: ["@IXHS-2382", "@IXHS-6581"] },
    async ({ usersMapping, adminTab, assert }) => {
      // Follow the same search-first pattern used by the sibling User
      // Mapping tests (IXHS-2379/2380/2381/2632): a known user
      // ("Sathyaraj") is seeded in the shared test env and has at least
      // one mapped team, which is what we need to exercise the clickable
      // team-name behaviour.
      await usersMapping.searchUser("Sathyaraj");
      await usersMapping.expandUserRow(0);

      // Scope the team-selection locator to the rendered expansion area.
      // Testid pattern `user-team-mapping-team-selection-{idx}` comes from
      // UserTeamsMappings.razor; prefix-match catches all team cells for
      // the expanded row.
      const teamElements = adminTab.locator('[data-testid^="user-team-mapping-team-selection-"]');
      const teamCount = await teamElements.count();
      await assert.assertTrue(
        teamCount > 0,
        'Expected at least one team-selection element after expanding the "Sathyaraj" row'
      );

      // Each team element should be structurally clickable: visible, cursor
      // pointer, non-empty text. The onclick handler navigates to the team
      // detail view — verified below by clicking the first one.
      for (let i = 0; i < teamCount; i++) {
        const el = teamElements.nth(i);
        await assert.assertElementVisible(el);
        const cursor = await el.evaluate((n) => window.getComputedStyle(n).cursor);
        await assert.assertTrue(
          cursor === "pointer",
          `Team element #${i} should have cursor:pointer (clickable); got "${cursor}"`
        );
        const teamText = ((await el.textContent()) ?? "").trim();
        await assert.assertTrue(teamText.length > 0, `Team element #${i} should render a non-empty team name`);
      }
      console.log(`ℹ️ IXHS-2382: ${teamCount} team-selection element(s) checked for clickability`);

      // Verify actual navigation by clicking the first team element and
      // confirming we leave the User Mapping tab for a team-detail view.
      const urlBefore = adminTab.url();
      const firstTeamText = ((await teamElements.first().textContent()) ?? "").trim();
      await teamElements.first().click();

      // Team detail view surfaces the Bulk Upload Members button
      // (Index.razor line 290) — use it as a stable post-navigation landmark.
      const landed = await adminTab
        .getByTestId("bulk-upload-members-button")
        .waitFor({ state: "visible", timeout: 15000 })
        .then(() => true)
        .catch(() => false);
      await assert.assertTrue(
        landed,
        `Clicking team "${firstTeamText}" should land on the team detail view (bulk-upload button visible). URL before=${urlBefore}, after=${adminTab.url()}`
      );

      console.log(`✅ IXHS-2382: Clicked "${firstTeamText}" — navigated to team detail view`);
    }
  );
});
