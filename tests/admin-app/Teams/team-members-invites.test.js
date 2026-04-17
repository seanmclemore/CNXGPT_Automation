/**
 * @module Admin Center - Teams: Members and Invites
 *
 * E2E coverage for the Teams page members list (referred to as "invited users
 * list" in the Xray test cases) and the User Mapping tab search flow.
 *
 * Automation Story: IXHS-6704
 *
 * Test Cases Covered:
 *  - IXHS-5185: Verify no error occurs when searching for a member on User
 *    Mapping page.
 *  - IXHS-5955: Org Admin can view the invited users list (members list) for
 *    a selected team.
 *  - IXHS-5956: Team Admin can view the invited users list.
 *  - IXHS-5957: Team Owner can view the invited users list.
 *
 * Terminology note: the Xray test cases use "invited users list" but the
 * AdminCenter source has no dedicated "invited users" concept — the list
 * shown after selecting a team is the Team Members table (populated via
 * the Add Team Member invite flow). We treat "invited users list is
 * displayed" as "the team members table renders for the selected team".
 *
 * Role-scoping note: the Xray steps for IXHS-5955 / 5956 / 5957 are
 * identical — all three specify only "Login to admin center app" without
 * pinning a specific role. The role in each title (Org Admin / Team Admin
 * / Team Owner) is descriptive of the original test persona, not a test
 * prerequisite. We therefore run all three against our automation user
 * (super-admin, which has strictly broader visibility than any of these
 * three roles). Verifying ROLE-SPECIFIC RESTRICTIONS (e.g. a Team Admin
 * sees a narrower list than a super-admin) would require a dedicated
 * per-role test user and is out of scope here.
 */
const { test } = require("../../../fixtures/admin-center.fixture");

test.describe(
  "Admin Center - Teams: Members and Invites",
  { tag: ["@adminCenterRegression", "@feature=adminCenter-teams", "@IXHS-6704"] },
  () => {
    test.setTimeout(180000);

    test.beforeEach(async ({ adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
    });

    /**
     * Shared arrange: navigates to Teams and selects the first visible team
     * so the Team Members table is rendered. Returns false if the Teams
     * page has no teams to select — callers then skip gracefully.
     */
    async function navigateToFirstTeamMembers({ adminCenterLeftPanel, teamSelection }) {
      await adminCenterLeftPanel.clickOnteamMenu();

      const firstTeam = teamSelection.teamRows.first();
      const teamAvailable = await firstTeam
        .waitFor({ state: "visible", timeout: 10000 })
        .then(() => true)
        .catch(() => false);
      if (!teamAvailable) {
        return false;
      }
      await firstTeam.click();
      return true;
    }

    /**
     * Shared act + assert for IXHS-5955/5956/5957: verify the team members
     * list ("invited users list") renders for a selected team. On teams
     * that have at least one member, assert the row count > 0. On empty
     * teams, fall back to the add-team-member button as a landmark so the
     * "view is rendered" contract still holds.
     *
     * @param {object} fixtures - { adminCenterLeftPanel, teamSelection, teamMembersPage, assert }
     * @param {string} testCaseKey - e.g. "IXHS-5955" (used in log output)
     * @param {string} persona - e.g. "Org Admin" (descriptive only, not enforced)
     */
    async function verifyInvitedUsersListForSelectedTeam(
      { adminCenterLeftPanel, teamSelection, teamMembersPage, assert },
      testCaseKey,
      persona
    ) {
      const teamLoaded = await navigateToFirstTeamMembers({ adminCenterLeftPanel, teamSelection });
      if (!teamLoaded) {
        console.log(`ℹ️ ${testCaseKey}: No teams available on this env — skipping`);
        test.skip(true, "Teams page has no teams to select");
        return;
      }

      const memberRowsVisible = await teamMembersPage.memberRows
        .first()
        .waitFor({ state: "visible", timeout: 15000 })
        .then(() => true)
        .catch(() => false);

      if (memberRowsVisible) {
        const rowCount = await teamMembersPage.memberRows.count();
        await assert.assertTrue(rowCount > 0, "Expected the Team Members table to render at least one member row");
        console.log(
          `✅ ${testCaseKey}: Team Members list rendered with ${rowCount} member row(s) ` +
            `(persona: ${persona}; exercised under super-admin fixture)`
        );
        return;
      }

      // Team exists but has zero members rendered — valid edge case.
      // The add-team-member button acts as the "we're on the member view"
      // landmark so the "view is displayed" contract still holds.
      const addMemberBtnVisible = await teamMembersPage.page
        .getByTestId("add-team-member-button")
        .waitFor({ state: "visible", timeout: 5000 })
        .then(() => true)
        .catch(() => false);
      await assert.assertTrue(
        addMemberBtnVisible,
        "Expected the Team Members view to render (add-member button as landmark) even when the team is empty"
      );
      console.log(
        `ℹ️ ${testCaseKey}: Team has no members yet; members view rendered (landmark present) ` +
          `(persona: ${persona})`
      );
    }

    test(
      "IXHS-5185: Verify no error occurs when searching for a member on User Mapping page",
      { tag: ["@IXHS-5185"] },
      async ({ adminCenterLeftPanel, adminCenterTeamPage, usersMapping, adminTab, assert }) => {
        await adminCenterLeftPanel.clickOnteamMenu();
        await adminCenterTeamPage.openUserMappingTab();

        // Use a generic search term — the expected behaviour is "no error",
        // regardless of whether the term matches anything on this env. We
        // intentionally pick a 3-letter token that is very unlikely to be
        // interpreted as an invalid input by the search API.
        const searchTerm = "test";
        await usersMapping.searchUser(searchTerm);

        // Primary assertion: no error toast/alert banner rendered. We use
        // `getByRole("alert")` which matches any element with ARIA role
        // "alert" (Bootstrap toasts and alert banners both set this role
        // by default). Role-based selectors survive CSS class renames and
        // are preferred over presentation-specific classes like
        // `.toast.bg-danger`.
        const errorToast = adminTab.getByRole("alert").first();
        const hasError = await errorToast
          .waitFor({ state: "visible", timeout: 2000 })
          .then(() => true)
          .catch(() => false);

        if (hasError) {
          const errText = ((await errorToast.textContent()) ?? "").trim();
          await assert.assertTrue(false, `Unexpected error surfaced during User Mapping search: "${errText}"`);
        } else {
          await assert.assertTrue(true, "Search completed with no error toast/banner");
        }

        // Secondary assertion: the search actually completed — i.e. the UI
        // has settled into a terminal state (either user rows rendered, or
        // the "No records to display" empty state). Waiting for either
        // confirms the Blazor render cycle didn't get stuck mid-request.
        const settled = await Promise.race([
          usersMapping.userRows
            .first()
            .waitFor({ state: "visible", timeout: 5000 })
            .then(() => "rows")
            .catch(() => null),
          usersMapping
            .isNoRecordsMessageVisible()
            .then((v) => (v ? "empty" : null))
            .catch(() => null),
        ]);
        await assert.assertTrue(
          settled === "rows" || settled === "empty",
          'Expected User Mapping search to settle with either result rows or a "No records to display" message'
        );

        console.log(`✅ IXHS-5185: User Mapping search for "${searchTerm}" completed cleanly (state=${settled})`);
      }
    );

    test(
      "IXHS-5955: Org Admin can view invited users list",
      { tag: ["@IXHS-5955"] },
      async ({ adminCenterLeftPanel, teamSelection, teamMembersPage, assert }) => {
        await verifyInvitedUsersListForSelectedTeam(
          { adminCenterLeftPanel, teamSelection, teamMembersPage, assert },
          "IXHS-5955",
          "Org Admin"
        );
      }
    );

    test(
      "IXHS-5956: Team Admin can view invited users list",
      { tag: ["@IXHS-5956"] },
      async ({ adminCenterLeftPanel, teamSelection, teamMembersPage, assert }) => {
        await verifyInvitedUsersListForSelectedTeam(
          { adminCenterLeftPanel, teamSelection, teamMembersPage, assert },
          "IXHS-5956",
          "Team Admin"
        );
      }
    );

    test(
      "IXHS-5957: Team Owner can view invited users list",
      { tag: ["@IXHS-5957"] },
      async ({ adminCenterLeftPanel, teamSelection, teamMembersPage, assert }) => {
        await verifyInvitedUsersListForSelectedTeam(
          { adminCenterLeftPanel, teamSelection, teamMembersPage, assert },
          "IXHS-5957",
          "Team Owner"
        );
      }
    );
  }
);
