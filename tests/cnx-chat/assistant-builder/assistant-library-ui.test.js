/**
 * @module Assistant Library UI
 *
 * IXHS-7457: Verify Assistant Library Page Background Color UI
 */
import { test } from "../../../fixtures/base.fixture";

test.describe(
  "Assistant Library UI",
  { tag: ["@feature=assistantLibrary", "@cnxchatRegression", "@IXHS-7683"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    test(
      "IXHS-7457: Verify Assistant Library page background color and Group By dropdown UI",
      { tag: ["@IXHS-7457", "@cnxgpt-release-2.0"] },
      async ({ assistantLibrary, assert }) => {
        // Step 1: Navigate to the Assistant Library
        await assistantLibrary.navigateToLibrary();
        console.log("Step 1: Navigated to Assistant Library");

        // Step 2: Verify the library page background color is not transparent/default
        const bgColor = await assistantLibrary.getLibraryBackgroundColor();
        console.log(`Step 2: Library background color: "${bgColor}"`);
        await assert.assertTrue(
          bgColor && bgColor !== "rgba(0, 0, 0, 0)" && bgColor !== "transparent",
          `Expected non-transparent background color, got: "${bgColor}"`
        );

        // Step 3: Verify the Group By dropdown is visible and properly styled
        const groupByVisible = await assistantLibrary.isGroupByDropdownVisible();
        await assert.assertTrue(groupByVisible, "Expected Group By dropdown to be visible in library view");
        console.log("Step 3: Group By dropdown is visible");

        console.log("IXHS-7457: Assistant Library background color and UI verified");
      }
    );
  }
);
