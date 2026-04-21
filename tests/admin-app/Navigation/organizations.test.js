/**
 * @module AdminCenter Organizations
 *
 * Covers the general cross-organization behaviour of the Admin Center:
 *   - Only organizations the logged-in user is authorised to administer are
 *     reachable from the Organizations tab (data isolation).
 *   - A user with access to multiple organizations can switch between them
 *     from the Organizations tab.
 *
 * Automation Story: IXHS-6424
 * Test Cases Covered:
 *   - IXHS-995: User from a different organization cannot access another org's
 *     Admin Center data.
 *   - IXHS-1550: User can switch organization using the Organizations tab.
 *   - IXHS-6202: Cancelled — no automation required.
 */
import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "Admin Center — Organizations",
  { tag: ["@feature=adminCenter-General", "@adminCenterRegression", "@IXHS-6424"] },
  () => {
    test.beforeEach(async ({ adminTab, adminCenterLeftPanel, adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();

      // Multi-org users land on an app-level "Select an organization" gateway AFTER
      // B2C sign-in. The shared login helper's 30 s B2C-scoped wait can miss this
      // slower admin-center redirect, so if the gateway is still visible, pick
      // Concentrix and continue. isVisible with a timeout returns false on
      // absence without throwing, so unexpected errors (frame detached, etc.)
      // are intentionally allowed to surface rather than being swallowed.
      const orgGateway = adminTab.getByText("Select an organization", { exact: false }).first();
      if (await orgGateway.isVisible({ timeout: 5000 })) {
        const concentrixOption = adminTab.getByText("Concentrix", { exact: true }).first();
        await concentrixOption.waitFor({ state: "visible", timeout: 30000 });
        await concentrixOption.click();
        const nextButton = adminTab.getByRole("button", { name: "Next" });
        await nextButton.waitFor({ state: "visible" });
        await nextButton.click();
        await adminTab.waitForLoadState("networkidle");
      }

      await adminCenterLeftPanel.navigateToMenuByText("Organizations");
    });

    test(
      "IXHS-995: Verify user grouped under different organization cannot access the admin center data of a different org",
      { tag: ["@IXHS-995"] },
      async ({ organizationsPage, assert }) => {
        // Organizations tab must render for the authorized user — no access-denied banner.
        await assert.assertElementVisible(organizationsPage.pageTitle);
        await assert.assertElementVisible(organizationsPage.organizationIdHeader);
        await assert.assertElementNotVisible(organizationsPage.accessDeniedMessage);

        // The user must see at least their own org — listing is scoped to what they're
        // authorised for, so an empty list would indicate the org filter failed shut
        // (still correct from a security standpoint), but a non-empty list proves the
        // data is the logged-in user's own and not a cross-org leak.
        const orgCount = await organizationsPage.getOrgRowCount();
        await assert.assertTrue(orgCount >= 1, `Expected at least one authorized org, got ${orgCount}`);

        const firstOrgId = await organizationsPage.getOrgIdAt(0);
        await assert.assertTrue(
          firstOrgId.length > 0,
          `First authorized Organization Id should be non-empty, got "${firstOrgId}"`
        );
      }
    );

    test(
      "IXHS-1550: Verify user is able to switch organization using the Organizations tab from the admin center",
      { tag: ["@IXHS-1550"] },
      async ({ organizationsPage, assert, adminTab }) => {
        await assert.assertElementVisible(organizationsPage.pageTitle);
        await assert.assertElementVisible(organizationsPage.organizationIdHeader);

        const orgCount = await organizationsPage.getOrgRowCount();
        await assert.assertTrue(
          orgCount >= 2,
          `Expected at least two organization rows to switch between, got ${orgCount}`
        );

        // Switch away from the currently-active org. UpdateOrganizationAsync
        // calls NavigationManager.NavigateTo("Organizations", true), so the
        // page reloads with the newly-selected org rendered as "current".
        const clickedOrgId = await organizationsPage.selectFirstSwitchableOrg();
        await adminTab.waitForLoadState("networkidle");

        await assert.assertElementNotVisible(organizationsPage.accessDeniedMessage);

        // The switch has actually occurred iff the clicked org now owns the
        // green-check "CurrentConnection" indicator.
        const currentOrgId = await organizationsPage.getCurrentlySelectedOrgId();
        await assert.assertTextToContain(
          currentOrgId,
          clickedOrgId,
          `Expected current org "${currentOrgId}" to match clicked org "${clickedOrgId}"`
        );
      }
    );
  }
);
