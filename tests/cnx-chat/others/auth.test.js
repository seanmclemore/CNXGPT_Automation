/**
 * @module CNXChat Login / Authentication
 *
 * Automation Story: IXHS-6613
 * Test Cases Covered:
 *   - IXHS-1434: Verify Featured tab is selected by default when user logs in
 *   - IXHS-2864: Sign out and verify it takes user to the sign-in page
 */
import { test } from "../../../fixtures/base.fixture";

test.describe(
  "CNXChat — Login / Authentication",
  { tag: ["@feature=auth", "@cnxchatRegression", "@IXHS-6613"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test(
      "IXHS-1434: Verify Featured tab is selected by default when user logs in",
      { tag: ["@IXHS-1434"] },
      async ({ assistantLibrary, assert }) => {
        // After login the user lands on the assistant library. The search bar is the
        // definitive signal that the library has rendered.
        await assistantLibrary.searchInput.waitFor({ state: "visible", timeout: 15000 });
        await assert.assertElementVisible(assistantLibrary.searchInput);

        // The first group header reflects the tab that is selected/shown by default.
        // For a fresh login it must be "Featured".
        const firstGroupTestId = await assistantLibrary.getFirstGroupName();
        await assert.assertTrue(
          firstGroupTestId === "groupNameHeader-Featured",
          `Expected Featured tab to be selected by default, first group header was "${firstGroupTestId}"`
        );
        console.log("IXHS-1434: Featured tab is selected by default after login");
      }
    );

    test(
      "IXHS-2864: Sign out and verify it takes user to the sign-in page",
      { tag: ["@IXHS-2864"] },
      async ({ page, loginPage, leftSideMenu, assert }) => {
        // Confirm we are signed in before attempting sign-out.
        await leftSideMenu.profile.waitFor({ state: "visible", timeout: 15000 });

        await leftSideMenu.signOut();

        // After sign-out the app redirects to /login (or the B2C logout URL which in
        // turn returns to /login). The Sign In button is the stable signal that the
        // login page has rendered.
        await loginPage.signInButton.waitFor({ state: "visible", timeout: 30000 });
        await assert.assertElementVisible(loginPage.signInButton);
        await assert.assertMatchesRegex(page.url(), /\/login/);
        console.log(`IXHS-2864: Sign-out returned the user to the sign-in page (${page.url()})`);
      }
    );
  }
);
