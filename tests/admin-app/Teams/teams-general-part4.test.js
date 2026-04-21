/**
 * @module Admin Center - Teams - General (Part 4)
 *
 * E2E coverage for miscellaneous Teams-page scenarios grouped under the
 * IXHS-6581 "Uncategorized (Part 4)" story. Covers member search variants
 * in the Add Team Member modal and Bulk Upload button visibility.
 *
 * Automation Story: IXHS-6581
 *
 * Test Cases Covered:
 *  - IXHS-2134: Teams - Search for a new member by last name
 *  - IXHS-2135: Teams - Search for a new member by email
 *  - IXHS-2136: Teams - Search for a new member by first and last name
 *  - IXHS-2367: Teams-Bulk Upload - Verify Bulk Upload Members button is present
 *
 * Covered under this story but authored in `users-mapping.test.js`:
 *  - IXHS-2382: Teams-UserMapping - Verify each team name in the result has a
 *    clickable link redirecting to the team's detail page. Moved there per
 *    review feedback since it exercises the same view as IXHS-2379/2380/2381
 *    and follows the search-first pattern those tests use.
 *
 * Deliberately NOT covered (out of scope for this automation story):
 *  - IXHS-2287: Consent PopUp Decline — this is a CNXChat (client-side)
 *    assistant sharing test, not an AdminCenter test. It belongs under a
 *    CNXChat automation story, not IXHS-6581. Flagged in the PR description.
 *
 * Design Notes:
 *  - Member search tests reuse the existing AddTeamMemberComponent helpers
 *    (_selectRole, _searchMember, _getFirstMemberName). We added
 *    _getFirstMemberEmail and _getFirstMemberRawText to support email-based
 *    and multi-field search without duplicating the text-parsing logic.
 *
 * Environment Requirements:
 *  - ADMIN_URL must be set.
 *  - testOrg (or equivalent) must have at least one team with at least one
 *    member to exercise the search flows. Tests skip gracefully if the
 *    Members/Owners roster is empty.
 */
import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Admin Center - Teams - General (Part 4)",
  { tag: ["@adminCenterRegression", "@feature=adminCenter-teams", "@IXHS-6581"] },
  () => {
    test.setTimeout(180000);

    test.beforeEach(async ({ adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
    });

    // Guarantee the Add Team Member modal is closed at the end of every test,
    // even if an assertion fails mid-test. Without this, a failed assertion
    // would leave the modal open and pollute the next test's state.
    test.afterEach(async ({ addTeamMembers }) => {
      await cancelAddMemberModal(addTeamMembers);
    });

    /**
     * Shared arrange: opens the Add Team Member modal on the first available
     * team and selects the "Member" role so the member list is populated.
     * Returns the component handles plus a cancel callback that caller
     * invokes in afterEach or test body to close the modal without saving.
     */
    async function openAddMemberModalOnFirstTeam({
      adminCenterLeftPanel,
      teamSelection,
      teamMembersPage,
      addTeamMembers,
    }) {
      await adminCenterLeftPanel.clickOnteamMenu();
      await teamSelection.teamRows.first().waitFor({ state: "visible" });
      await teamSelection.teamRows.first().click();

      const addMemberBtn = teamMembersPage.page.getByTestId("add-team-member-button");
      await addMemberBtn.waitFor({ state: "visible" });
      await teamMembersPage.openAddTeamMember();

      await addTeamMembers._selectRole("Member");
    }

    /**
     * Short-circuit helper: returns true when the current role tab has at
     * least one member available to add. If not (every org user is already
     * on the team), callers skip with ℹ️ rather than waiting out the full
     * test timeout in _getFirstMemberName.
     */
    async function requireAvailableMembers(addTeamMembers, testCaseKey) {
      const hasMembers = await addTeamMembers.hasAvailableMembers(5000);
      if (!hasMembers) {
        console.log(`ℹ️ ${testCaseKey}: No members available to add (all org users already on this team) — skipping`);
        await cancelAddMemberModal(addTeamMembers);
        test.skip(true, "Add Team Member list is empty on this env — no members available to search");
      }
    }

    /**
     * Clicks the modal's Cancel button if visible so tests never persist
     * membership changes. Safe to call multiple times.
     */
    async function cancelAddMemberModal(addTeamMembers) {
      const cancelBtn = addTeamMembers.page.getByTestId("modal-cancel-button").first();
      if (await cancelBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
        await cancelBtn.click({ timeout: 5000 }).catch(() => {});
        await cancelBtn.waitFor({ state: "hidden", timeout: 5000 }).catch(() => {});
      }
    }

    test(
      "IXHS-2134: Search for a new member by last name",
      { tag: ["@IXHS-2134"] },
      async ({ adminCenterLeftPanel, teamSelection, teamMembersPage, addTeamMembers, assert }) => {
        await openAddMemberModalOnFirstTeam({ adminCenterLeftPanel, teamSelection, teamMembersPage, addTeamMembers });
        await requireAvailableMembers(addTeamMembers, "IXHS-2134");

        const fullName = await addTeamMembers._getFirstMemberName();
        const parts = fullName.split(" ").filter(Boolean);
        if (parts.length < 2) {
          console.log(`ℹ️ IXHS-2134: First member "${fullName}" has no separable last name — skipping`);
          await cancelAddMemberModal(addTeamMembers);
          test.skip(true, "No member with multi-part name available to derive a last name");
        }
        const lastName = parts[parts.length - 1];
        console.log(`Derived last name "${lastName}" from full name "${fullName}"`);

        await addTeamMembers._searchMember(lastName);

        const firstResult = addTeamMembers.memberButtonByIndex(0);
        await firstResult.waitFor({ state: "visible", timeout: 8000 });
        const resultText = await firstResult.textContent();
        await assert.assertTrue(
          resultText.includes(lastName),
          `First search result should contain last name "${lastName}"; got "${resultText}"`
        );

        await cancelAddMemberModal(addTeamMembers);
        console.log(`✅ IXHS-2134: Search by last name "${lastName}" returned matching result`);
      }
    );

    test(
      "IXHS-2135: Search for a new member by email",
      { tag: ["@IXHS-2135"] },
      async ({ adminCenterLeftPanel, teamSelection, teamMembersPage, addTeamMembers, assert }) => {
        await openAddMemberModalOnFirstTeam({ adminCenterLeftPanel, teamSelection, teamMembersPage, addTeamMembers });
        await requireAvailableMembers(addTeamMembers, "IXHS-2135");

        const email = await addTeamMembers._getFirstMemberEmail();
        if (!email) {
          console.log("ℹ️ IXHS-2135: First member has no parseable email in display text — skipping");
          await cancelAddMemberModal(addTeamMembers);
          test.skip(true, "No member with a parseable email available for search");
        }
        console.log(`Searching by email: "${email}"`);

        await addTeamMembers._searchMember(email);

        const firstResult = addTeamMembers.memberButtonByIndex(0);
        await firstResult.waitFor({ state: "visible", timeout: 8000 });
        const resultText = await firstResult.textContent();
        await assert.assertTrue(
          resultText.includes(email),
          `First search result should contain email "${email}"; got "${resultText}"`
        );

        await cancelAddMemberModal(addTeamMembers);
        console.log(`✅ IXHS-2135: Search by email "${email}" returned matching result`);
      }
    );

    test(
      "IXHS-2136: Search for a new member by first and last name",
      { tag: ["@IXHS-2136"] },
      async ({ adminCenterLeftPanel, teamSelection, teamMembersPage, addTeamMembers, assert }) => {
        await openAddMemberModalOnFirstTeam({ adminCenterLeftPanel, teamSelection, teamMembersPage, addTeamMembers });
        await requireAvailableMembers(addTeamMembers, "IXHS-2136");

        const fullName = await addTeamMembers._getFirstMemberName();
        if (fullName.split(" ").filter(Boolean).length < 2) {
          console.log(`ℹ️ IXHS-2136: First member "${fullName}" is single-word — skipping full-name search`);
          await cancelAddMemberModal(addTeamMembers);
          test.skip(true, "No member with multi-part name available for full-name search");
        }
        console.log(`Searching by full name: "${fullName}"`);

        await addTeamMembers._searchMember(fullName);

        const firstResult = addTeamMembers.memberButtonByIndex(0);
        await firstResult.waitFor({ state: "visible", timeout: 8000 });
        const resultText = await firstResult.textContent();
        await assert.assertTrue(
          resultText.includes(fullName),
          `First search result should contain full name "${fullName}"; got "${resultText}"`
        );

        await cancelAddMemberModal(addTeamMembers);
        console.log(`✅ IXHS-2136: Search by full name "${fullName}" returned matching result`);
      }
    );

    test(
      "IXHS-2367: Verify Bulk Upload Members button is present on a selected team",
      { tag: ["@IXHS-2367"] },
      async ({ adminCenterLeftPanel, teamSelection, teamMembersPage, assert }) => {
        // ARRANGE — navigate into the first team so the team member view renders.
        await adminCenterLeftPanel.clickOnteamMenu();
        await teamSelection.teamRows.first().waitFor({ state: "visible" });
        await teamSelection.teamRows.first().click();

        // Wait for the team member view to be present (add-team-member button
        // is a stable marker that the view is loaded).
        const addMemberBtn = teamMembersPage.page.getByTestId("add-team-member-button");
        await addMemberBtn.waitFor({ state: "visible", timeout: 15000 });

        // ASSERT — the Bulk Upload Members button is rendered on this view.
        await assert.assertElementVisible(teamMembersPage.bulkUploadMembersBtn);
        console.log('✅ IXHS-2367: "Bulk Upload Members" button is visible on the selected team');
      }
    );

    // IXHS-2382 was originally authored here but belongs with the User
    // Mapping suite (same view, same search-first pattern). Moved to
    // `tests/admin-app/Teams/users-mapping.test.js` per review feedback.
  }
);
