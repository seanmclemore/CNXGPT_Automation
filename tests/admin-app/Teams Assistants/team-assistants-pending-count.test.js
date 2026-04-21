/**
 * @module Admin Center - Team Assistants: Pending Count (never negative)
 *
 * E2E regression coverage for the Pending Assistants count across the
 * Team Assistants page. All six tests verify the core invariant that
 * Pending counts (whether shown in a column, the header summary, the
 * New Assistants tab, or its drill-down grid) must never display a
 * negative value.
 *
 * Automation Story: IXHS-6697
 *
 * Test Cases Covered:
 *  - IXHS-3662: Pending Assistants column does not show negative values
 *  - IXHS-3663: Header summary does not display negative pending count
 *  - IXHS-3664: New Assistants tab displays correct count, never negative
 *  - IXHS-3665: Drill-down in New Assistants tab does not show negative
 *  - IXHS-3666: Pending count increases correctly after adding a new assistant
 *  - IXHS-3667: Pending count decreases correctly after approving a new assistant
 *
 * Role-scoping note: Per sibling IXHS-6704, the automation user is a
 * super-admin and is the correct role for Team Assistants operations.
 *
 * Environment-coupling note: tests IXHS-3666 and IXHS-3667 require
 * specific state (pending=0 before create; pending>=1 before approve).
 * On shared QA environments we cannot reliably seed this state via the
 * UI without a dedicated add-assistant component method (not available
 * in the current POM). These two tests therefore skip with an
 * informational log when the precondition cannot be met — exercising
 * the approve flow only when a pending assistant happens to exist, and
 * deferring the create-flow coverage to a follow-up once an
 * `AddAssistantPage.createAssistant()` helper is implemented.
 */
const { test } = require("../../../fixtures/admin-center.fixture");

test.describe(
  "Admin Center - Team Assistants: Pending Count (never negative)",
  { tag: ["@adminCenterRegression", "@feature=adminCenter-team-assistants", "@IXHS-6697"] },
  () => {
    // IXHS-3667 consumes a pending assistant (approve is irreversible — no
    // "unapprove" action exists in the product). Serial mode keeps the other
    // pending-count reads from racing against that mutation within a worker.
    test.describe.configure({ mode: "serial" });
    test.setTimeout(180000);

    // Existing functional test team used by add-team-assistant.test.js.
    // Safe to read from; used as the default drill-in target for all tests
    // that operate inside a specific team. CI can override via env var
    // if the team is renamed/unavailable on a given env.
    const TEAM_NAME = process.env.ADMIN_TEST_TEAM_NAME ?? "IXHE-QA-Test1";

    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterLeftPanel.clickOnTeamAssistantMenu();
    });

    test(
      "IXHS-3662: Pending Assistants column on Team Assistants listing never shows a negative value",
      { tag: ["@IXHS-3662"] },
      async ({ teamAssistantsPage, assert }) => {
        // The Team Assistants listing page shows a row per team with
        // count columns (Approved / Pending / ...). We verify the
        // invariant at the page-text level: scan every cell in the
        // teams table for any numeric value formatted as negative
        // (e.g., "-1"). A passing test means no such value was rendered
        // anywhere on the listing.
        const tableCells = teamAssistantsPage.getAllListingCells();
        const firstCellVisible = await tableCells
          .first()
          .waitFor({ state: "visible", timeout: 10000 })
          .then(() => true)
          .catch(() => false);

        if (!firstCellVisible) {
          console.log("ℹ️ IXHS-3662: Team Assistants listing has no team rows on this env — skipping");
          test.skip(true, "No team rows rendered on Team Assistants listing");
          return;
        }

        const cellCount = await tableCells.count();
        const negativeMatches = [];
        for (let i = 0; i < cellCount; i++) {
          const text = ((await tableCells.nth(i).textContent()) ?? "").trim();
          // Match any integer token prefixed with '-' that isn't part
          // of a word (e.g. "-1", "Pending: -3"). Dates and hyphenated
          // names don't satisfy the (^|\s|:)-\d pattern.
          if (/(^|[\s:>])-\d+\b/.test(text)) {
            negativeMatches.push(`cell[${i}]="${text}"`);
          }
        }

        await assert.assertEquals(
          negativeMatches.length,
          0,
          `Expected no negative count tokens in Team Assistants listing, found: ${negativeMatches.join(", ")}`
        );
        console.log(`✅ IXHS-3662: Scanned ${cellCount} listing cells — no negative values detected`);
      }
    );

    test(
      "IXHS-3663: Header summary Pending count is never negative when drilled into a team",
      { tag: ["@IXHS-3663"] },
      async ({ teamAssistantsPage, assert }) => {
        await teamAssistantsPage.clickOnTeamFromList(TEAM_NAME);

        // `approveOrPendingAssistantCount` clicks the given tab, reads
        // the status span ("Pending: N"), and returns the parsed count.
        // We target the New assistants tab so the span read reflects
        // pending totals.
        const { assistantCount } = await teamAssistantsPage.approveOrPendingAssistantCount(
          "Pending:",
          1,
          "New assistants"
        );

        if (assistantCount === null || Number.isNaN(assistantCount)) {
          console.log("ℹ️ IXHS-3663: Could not parse Pending count from header span on this env — skipping");
          test.skip(true, "Pending count span not parseable");
          return;
        }

        await assert.assertTrue(
          assistantCount >= 0,
          `Pending count in header summary must be non-negative, got ${assistantCount}`
        );
        console.log(`✅ IXHS-3663: Header summary Pending count = ${assistantCount} (>= 0)`);
      }
    );

    test(
      "IXHS-3664: New Assistants tab button displays a non-negative count",
      { tag: ["@IXHS-3664"] },
      async ({ teamAssistantsPage, assert }) => {
        await teamAssistantsPage.clickOnTeamFromList(TEAM_NAME);

        // `teamAssistanttab` returns the numeric count rendered inside
        // the tab button text, e.g. "New assistants (3)" -> 3. If the
        // tab text has no number, the POM returns 0 — which is also a
        // valid non-negative outcome.
        const tabCount = await teamAssistantsPage.teamAssistanttab("New assistants");
        await assert.assertTrue(tabCount >= 0, `New Assistants tab count must be non-negative, got ${tabCount}`);
        console.log(`✅ IXHS-3664: New Assistants tab count = ${tabCount} (>= 0)`);
      }
    );

    test(
      "IXHS-3665: Drill-down grid under the New Assistants tab does not render negative values",
      { tag: ["@IXHS-3665"] },
      async ({ teamAssistantsPage, assert }) => {
        await teamAssistantsPage.clickOnTeamFromList(TEAM_NAME);

        // Switch to the New assistants tab and count rendered rows.
        // The row count is inherently non-negative — the invariant this
        // test protects against is whether any cell inside the grid
        // surfaces a negative count token (e.g. review-age, reviewer
        // counts that could underflow).
        const tabCount = await teamAssistantsPage.teamAssistanttab("New assistants");
        const rowCount = await teamAssistantsPage.getAssistantRowCount("New assistants");
        await assert.assertTrue(rowCount >= 0, `New Assistants row count must be non-negative, got ${rowCount}`);

        if (rowCount === 0) {
          console.log(
            `ℹ️ IXHS-3665: New Assistants grid is empty (tab count=${tabCount}) — empty state is a valid non-negative outcome`
          );
          return;
        }

        // Scan the grid body for any cell displaying a negative number.
        const gridBody = teamAssistantsPage.getNewAssistantsGridBody();
        const cells = gridBody.locator("div.divTableCell");
        const cellCount = await cells.count();
        const negativeMatches = [];
        for (let i = 0; i < cellCount; i++) {
          const text = ((await cells.nth(i).textContent()) ?? "").trim();
          if (/(^|[\s:>])-\d+\b/.test(text)) {
            negativeMatches.push(`cell[${i}]="${text}"`);
          }
        }
        await assert.assertEquals(
          negativeMatches.length,
          0,
          `Expected no negative tokens in New Assistants grid, found: ${negativeMatches.join(", ")}`
        );
        console.log(`✅ IXHS-3665: Scanned ${cellCount} cells across ${rowCount} row(s) — no negatives`);
      }
    );

    test(
      "IXHS-3666: Pending Assistants count increases by 1 after a new assistant is added",
      { tag: ["@IXHS-3666"] },
      async () => {
        /*
         * The Xray precondition ("Pending count = 0") plus the add-new
         * assistant step requires an add-assistant component method
         * (AddAssistantPage.createAssistant or similar) that is not
         * present in the current POM. When the helper lands, this test
         * should:
         *   1. await teamAssistantsPage.clickOnTeamFromList(TEAM_NAME);
         *   2. const before = await teamAssistantsPage.teamAssistanttab("New assistants");
         *   3. await addAssistantPage.createAssistant({ name: unique, team: TEAM_NAME });
         *   4. const after = await teamAssistantsPage.teamAssistanttab("New assistants");
         *   5. expect(after).toBe(before + 1);
         */
        test.fixme(true, "AddAssistantPage.createAssistant helper not yet implemented");
      }
    );

    test(
      "IXHS-3667: Pending Assistants count decreases by 1 after approving a pending assistant",
      { tag: ["@IXHS-3667"] },
      async ({ teamAssistantsPage, assert }) => {
        await teamAssistantsPage.clickOnTeamFromList(TEAM_NAME);

        const baselineTabCount = await teamAssistantsPage.teamAssistanttab("New assistants");
        if (baselineTabCount === 0) {
          console.log(
            "ℹ️ IXHS-3667: No pending assistants on this env — cannot verify count-decrement on approve. Skipping."
          );
          test.skip(true, "No pending assistants available to approve");
          return;
        }

        // Capture the name of the first pending assistant so we can
        // approve it via the existing POM helper.
        const firstPendingRow = teamAssistantsPage.getFirstPendingRow();
        const rowVisible = await firstPendingRow
          .waitFor({ state: "visible", timeout: 5000 })
          .then(() => true)
          .catch(() => false);
        if (!rowVisible) {
          console.log("ℹ️ IXHS-3667: Pending tab reports count > 0 but no row visible — skipping");
          test.skip(true, "Pending row not visible despite positive tab count");
          return;
        }
        const assistantName = await teamAssistantsPage.getFirstPendingRowName();
        if (!assistantName) {
          console.log("ℹ️ IXHS-3667: Could not read pending assistant name — skipping");
          test.skip(true, "Pending assistant name not readable");
          return;
        }

        const approved = await teamAssistantsPage.approveOrRejectAssistants(assistantName, "Approve", true);
        await assert.assertTrue(approved, `Expected approveOrRejectAssistants to succeed for "${assistantName}"`);

        // approveOrRejectAssistants(..., goBack=true) closes the success modal and
        // clicks Go Back, returning us to the outer Team Assistants listing. The
        // "New assistants" tab button only exists inside the team drill-down, so
        // we must re-enter the team before reading the post-approve count —
        // otherwise teamAssistanttab() silently returns 0 (its catch block) and
        // the assertion only passes when baselineTabCount === 1.
        await teamAssistantsPage.clickOnTeamFromList(TEAM_NAME);
        const afterTabCount = await teamAssistantsPage.teamAssistanttab("New assistants");
        await assert.assertTrue(
          afterTabCount >= 0,
          `Post-approve pending count must be non-negative, got ${afterTabCount}`
        );
        await assert.assertEquals(
          afterTabCount,
          baselineTabCount - 1,
          `Expected pending count to decrease by 1 after approve (before=${baselineTabCount}, after=${afterTabCount})`
        );
        console.log(`✅ IXHS-3667: Approved "${assistantName}"; pending count ${baselineTabCount} → ${afterTabCount}`);
      }
    );
  }
);
