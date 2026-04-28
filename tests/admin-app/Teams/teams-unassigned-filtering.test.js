/**
 * @module Admin Center - Teams - Unassigned Users Filtering
 *
 * Tests the per-column filter operators (Contains, Does Not Contain, Starts With,
 * Ends With, Equals) on the Unassigned Users grid of the Teams page. The grid is
 * rendered by Blazor-Bootstrap 3.3.1's Grid component with `AllowFiltering="true"`
 * on the Name and Email columns.
 *
 * Each test is data-agnostic: it reads the first visible unassigned user's
 * actual name/email at runtime and derives its filter substrings. In environments
 * with zero unassigned users, each test logs an informational skip.
 *
 * Automation Story: IXHS-6737
 *
 * Test Cases Covered:
 *  - IXHS-1866: Teams - Verify users can be seen, searched, and filtered within the "Unassigned" section
 *  - IXHS-1870: Teams - Apply contains filters for the user's and email id's in "Unassigned" section
 *  - IXHS-1871: Teams - Apply not contains filters for the user's and email id's in "Unassigned" section
 *  - IXHS-1873: Teams - Apply starts with filters for the user's and email id's in "Unassigned" section
 *  - IXHS-1874: Teams - Apply ends with filter for the user's and email id's in "Unassigned" section
 *  - IXHS-1875: Teams - Apply equals filter for the user's and email id's in "Unassigned" section
 */
import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Admin Center - Teams - Unassigned Users Filtering",
  { tag: ["@adminCenterRegression", "@feature=adminCenter-teams"] },
  () => {
    test.setTimeout(90000);

    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel, adminCenterTeamPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      await adminCenterLeftPanel.clickOnteamMenu();
      await adminCenterTeamPage.clickViewUnassigned();
    });

    test(
      'IXHS-1866: Teams - Verify users can be seen, searched, and filtered within the "Unassigned" section',
      { tag: ["@IXHS-6737"] },
      async ({ adminCenterTeamPage, assert }) => {
        const initialCount = await adminCenterTeamPage.getUnassignedUserCount();
        if (initialCount === 0) {
          test.skip(true, "No unassigned users in this environment — search/filter not exercisable");
        }
        await assert.assertTrue(initialCount > 0, "Unassigned users should be listed");

        // Non-existent search — grid should render zero rows
        const missing = "zxq-no-such-user-123-unique";
        await adminCenterTeamPage.applyUnassignedFilter("name", "contains", missing);
        const finalCount = await adminCenterTeamPage.getUnassignedUserCount();
        await assert.assertEquals(0, finalCount, `Non-existent search "${missing}" should return zero rows`);

        console.log(`✅ IXHS-1866: Unassigned users listed and returns empty for "${missing}"`);
      }
    );

    test(
      "IXHS-1870: Teams - Apply contains filters for the user's and email id's in \"Unassigned\" section",
      { tag: ["@IXHS-6737"] },
      async ({ adminCenterTeamPage, assert }) => {
        if ((await adminCenterTeamPage.getUnassignedUserCount()) === 0) {
          test.skip(true, "No unassigned users in this environment — contains filter not exercisable");
        }
        const [firstName] = await adminCenterTeamPage.getVisibleUnassignedNames();
        const [firstEmail] = await adminCenterTeamPage.getVisibleUnassignedEmails();

        // Name — Contains a 3-char substring in the middle of the first user's name
        const nameNeedle = firstName.replace(/\s+/g, "").slice(1, 4) || firstName.slice(0, 2);
        await adminCenterTeamPage.applyUnassignedFilter("name", "contains", nameNeedle);
        const names = await adminCenterTeamPage.getVisibleUnassignedNames();
        await assert.assertTrue(names.length > 0, `Contains filter on name "${nameNeedle}" should return results`);
        for (const n of names) {
          await assert.assertTrue(
            n.toLowerCase().includes(nameNeedle.toLowerCase()),
            `Name "${n}" should contain "${nameNeedle}"`
          );
        }
        await adminCenterTeamPage.clearUnassignedFilter("name");

        // Email — Contains the domain portion of the first user's email
        const emailDomain = firstEmail.split("@")[1] || firstEmail;
        await adminCenterTeamPage.applyUnassignedFilter("email", "contains", emailDomain);
        const emails = await adminCenterTeamPage.getVisibleUnassignedEmails();
        await assert.assertTrue(emails.length > 0, `Contains filter on email "${emailDomain}" should return results`);
        for (const e of emails) {
          await assert.assertTrue(
            e.toLowerCase().includes(emailDomain.toLowerCase()),
            `Email "${e}" should contain "${emailDomain}"`
          );
        }

        console.log(
          `✅ IXHS-1870: Contains filter matches names containing "${nameNeedle}" and emails containing "${emailDomain}"`
        );
      }
    );

    test(
      "IXHS-1871: Teams - Apply not contains filters for the user's and email id's in \"Unassigned\" section",
      { tag: ["@IXHS-6737"] },
      async ({ adminCenterTeamPage, assert }) => {
        const initialCount = await adminCenterTeamPage.getUnassignedUserCount();
        if (initialCount === 0) {
          test.skip(true, "No unassigned users in this environment — not-contains filter not exercisable");
        }
        const [firstName] = await adminCenterTeamPage.getVisibleUnassignedNames();
        const [firstEmail] = await adminCenterTeamPage.getVisibleUnassignedEmails();

        // Name — Does Not Contain the first user's first-name token
        const nameNeedle = firstName.split(" ")[0];
        await adminCenterTeamPage.applyUnassignedFilter("name", "doesNotContain", nameNeedle);
        const names = await adminCenterTeamPage.getVisibleUnassignedNames();
        for (const n of names) {
          await assert.assertFalse(
            n.toLowerCase().includes(nameNeedle.toLowerCase()),
            `Name "${n}" should NOT contain "${nameNeedle}"`
          );
        }
        await adminCenterTeamPage.clearUnassignedFilter("name");

        // Email — Does Not Contain the local part of the first email
        const emailLocal = firstEmail.split("@")[0];
        await adminCenterTeamPage.applyUnassignedFilter("email", "doesNotContain", emailLocal);
        const emails = await adminCenterTeamPage.getVisibleUnassignedEmails();
        for (const e of emails) {
          await assert.assertFalse(
            e.toLowerCase().includes(emailLocal.toLowerCase()),
            `Email "${e}" should NOT contain "${emailLocal}"`
          );
        }

        console.log(
          `✅ IXHS-1871: Does-Not-Contain filter excludes names with "${nameNeedle}" and emails with "${emailLocal}"`
        );
      }
    );

    test(
      "IXHS-1873: Teams - Apply starts with filters for the user's and email id's in \"Unassigned\" section",
      { tag: ["@IXHS-6737"] },
      async ({ adminCenterTeamPage, assert }) => {
        if ((await adminCenterTeamPage.getUnassignedUserCount()) === 0) {
          test.skip(true, "No unassigned users in this environment — starts-with filter not exercisable");
        }
        const [firstName] = await adminCenterTeamPage.getVisibleUnassignedNames();
        const [firstEmail] = await adminCenterTeamPage.getVisibleUnassignedEmails();

        // Name — Starts With the first 2 characters of the first user's name
        const namePrefix = firstName.slice(0, 2);
        await adminCenterTeamPage.applyUnassignedFilter("name", "startsWith", namePrefix);
        const names = await adminCenterTeamPage.getVisibleUnassignedNames();
        await assert.assertTrue(names.length > 0, `Starts With "${namePrefix}" should return results`);
        for (const n of names) {
          await assert.assertTrue(
            n.toLowerCase().startsWith(namePrefix.toLowerCase()),
            `Name "${n}" should start with "${namePrefix}"`
          );
        }
        await adminCenterTeamPage.clearUnassignedFilter("name");

        // Email — Starts With the first 4 characters of the first email
        const emailPrefix = firstEmail.slice(0, 4);
        await adminCenterTeamPage.applyUnassignedFilter("email", "startsWith", emailPrefix);
        const emails = await adminCenterTeamPage.getVisibleUnassignedEmails();
        await assert.assertTrue(emails.length > 0, `Starts With "${emailPrefix}" should return results`);
        for (const e of emails) {
          await assert.assertTrue(
            e.toLowerCase().startsWith(emailPrefix.toLowerCase()),
            `Email "${e}" should start with "${emailPrefix}"`
          );
        }

        console.log(
          `✅ IXHS-1873: Starts-With filter matches names starting with "${namePrefix}" and emails starting with "${emailPrefix}"`
        );
      }
    );

    test(
      "IXHS-1874: Teams - Apply ends with filter for the user's and email id's in \"Unassigned\" section",
      { tag: ["@IXHS-6737"] },
      async ({ adminCenterTeamPage, assert }) => {
        if ((await adminCenterTeamPage.getUnassignedUserCount()) === 0) {
          test.skip(true, "No unassigned users in this environment — ends-with filter not exercisable");
        }
        const [firstName] = await adminCenterTeamPage.getVisibleUnassignedNames();
        const [firstEmail] = await adminCenterTeamPage.getVisibleUnassignedEmails();

        // Name — Ends With the last 3 characters of the first user's name
        const nameSuffix = firstName.slice(-3);
        await adminCenterTeamPage.applyUnassignedFilter("name", "endsWith", nameSuffix);
        const names = await adminCenterTeamPage.getVisibleUnassignedNames();
        await assert.assertTrue(names.length > 0, `Ends With "${nameSuffix}" should return results`);
        for (const n of names) {
          await assert.assertTrue(
            n.toLowerCase().endsWith(nameSuffix.toLowerCase()),
            `Name "${n}" should end with "${nameSuffix}"`
          );
        }
        await adminCenterTeamPage.clearUnassignedFilter("name");

        // Email — Ends With the TLD+domain portion ("example.com" etc.)
        const emailSuffix = firstEmail.split("@")[1] || firstEmail.slice(-4);
        await adminCenterTeamPage.applyUnassignedFilter("email", "endsWith", emailSuffix);
        const emails = await adminCenterTeamPage.getVisibleUnassignedEmails();
        await assert.assertTrue(emails.length > 0, `Ends With "${emailSuffix}" should return results`);
        for (const e of emails) {
          await assert.assertTrue(
            e.toLowerCase().endsWith(emailSuffix.toLowerCase()),
            `Email "${e}" should end with "${emailSuffix}"`
          );
        }

        console.log(
          `✅ IXHS-1874: Ends-With filter matches names ending with "${nameSuffix}" and emails ending with "${emailSuffix}"`
        );
      }
    );

    test(
      "IXHS-1875: Teams - Apply equals filter for the user's and email id's in \"Unassigned\" section",
      { tag: ["@IXHS-6737"] },
      async ({ adminCenterTeamPage, assert }) => {
        if ((await adminCenterTeamPage.getUnassignedUserCount()) === 0) {
          test.skip(true, "No unassigned users in this environment — equals filter not exercisable");
        }
        const [firstName] = await adminCenterTeamPage.getVisibleUnassignedNames();
        const [firstEmail] = await adminCenterTeamPage.getVisibleUnassignedEmails();

        // Name — Equals the full first-user name — every visible row must match exactly
        await adminCenterTeamPage.applyUnassignedFilter("name", "equals", firstName);
        const names = await adminCenterTeamPage.getVisibleUnassignedNames();
        await assert.assertTrue(names.length >= 1, `Equals "${firstName}" should return at least 1 match`);
        for (const n of names) {
          await assert.assertEquals(firstName, n, `Equals filter result "${n}" should exactly match "${firstName}"`);
        }
        await adminCenterTeamPage.clearUnassignedFilter("name");

        // Email — Equals the full first-user email — every visible row must match exactly
        await adminCenterTeamPage.applyUnassignedFilter("email", "equals", firstEmail);
        const emails = await adminCenterTeamPage.getVisibleUnassignedEmails();
        await assert.assertTrue(emails.length >= 1, `Equals "${firstEmail}" should return at least 1 match`);
        for (const e of emails) {
          await assert.assertEquals(firstEmail, e, `Equals filter result "${e}" should exactly match "${firstEmail}"`);
        }

        console.log(
          `✅ IXHS-1875: Equals filter returns only rows matching name "${firstName}" and email "${firstEmail}"`
        );
      }
    );
  }
);
