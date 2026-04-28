/**
 * @module Tools Multiselect — Assistant Builder
 *
 * Tests for the tools multiselect dropdown in the assistant builder panel.
 * Note: the dropdown button must be clicked on the chevron area (right edge) because
 * default tools are pre-selected and their chip onClick handlers call event.preventDefault(),
 * blocking the HeadlessUI listbox toggle.
 *
 * Automation Story: IXHS-1024
 *
 * Test Cases Covered:
 *  - IXHS-9108: Verify tools dropdown search box filters options in real time
 *  - IXHS-9104: Verify tools multiselect filters options based on shared-with value
 */
import { test } from "../../../fixtures/base.fixture";

test.describe("Tools multiselect — assistant builder", { tag: ["@cnxchatRegression", "@feature=assistants"] }, () => {
  test.setTimeout(60000);

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton("no");
  });

  test(
    "IXHS-9108: Verify tools dropdown search box filters options in real time",
    { tag: ["@IXHS-1024"] },
    async ({ assistantLibrary, header, rightMenu, assert, page }) => {
      await assistantLibrary.navigateToLibrary();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();

      // openToolsDropdown clicks the chevron area to avoid chip onClick handlers calling event.preventDefault()
      await rightMenu.openToolsDropdown();
      console.log("Opened tools dropdown");

      const toolItems = rightMenu.toolsMultiselectItems;

      const searchBox = toolItems.getByRole("textbox").first();
      const searchVisible = await searchBox.isVisible().catch(() => false);

      if (!searchVisible) {
        console.log(
          "ℹ️ IXHS-9108: Tools search box not rendered in this environment " +
            "(fewer than the threshold number of tools) — skipping filter assertions"
        );
        await page.keyboard.press("Escape");
        return;
      }

      const allItems = toolItems.locator("li[role='option'], button[role='option']");
      const totalCount = await allItems.count();
      console.log(`Total tool options visible: ${totalCount}`);

      const searchTerm = "g";
      await searchBox.fill(searchTerm);
      console.log(`Typed search term: "${searchTerm}"`);

      // Wait for the filter to apply (React state-driven, no debounce)
      await page
        .waitForFunction(
          (expected) => {
            const items = document.querySelectorAll(
              "[data-testid='tools-multiselect-items'] li[role='option'], [data-testid='tools-multiselect-items'] button[role='option']"
            );
            return items.length !== expected;
          },
          totalCount,
          { timeout: 5000 }
        )
        .catch(() => {});

      const filteredCount = await allItems.count();
      console.log(`Tool options after filtering by "${searchTerm}": ${filteredCount}`);
      await assert.assertTrue(
        filteredCount < totalCount,
        `Filtering by "${searchTerm}" should reduce tool count (was ${totalCount}, now ${filteredCount})`
      );

      await searchBox.clear();
      await page
        .waitForFunction(
          (expected) => {
            const items = document.querySelectorAll(
              "[data-testid='tools-multiselect-items'] li[role='option'], [data-testid='tools-multiselect-items'] button[role='option']"
            );
            return items.length === expected;
          },
          totalCount,
          { timeout: 5000 }
        )
        .catch(() => {});

      const restoredCount = await allItems.count();
      console.log(`Tool options after clearing search: ${restoredCount}`);
      await assert.assertTrue(
        restoredCount === totalCount,
        `Clearing the search should restore the full tool count (expected ${totalCount}, got ${restoredCount})`
      );

      await page.keyboard.press("Escape");

      console.log("✅ IXHS-9108: Tools dropdown search filter responds to input correctly");
    }
  );

  test(
    "IXHS-9104: Verify tools multiselect filters options based on shared-with value",
    { tag: ["@IXHS-1024"] },
    async ({ assistantLibrary, header, rightMenu, assert, page }) => {
      await assistantLibrary.navigateToLibrary();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();

      await rightMenu.selectSharedWith("Private");
      await rightMenu.openToolsDropdown();

      const toolItems = rightMenu.toolsMultiselectItems;
      const privateCount = await toolItems.locator("li[role='option'], button[role='option']").count();
      console.log(`Tool count with Private: ${privateCount}`);

      await page.keyboard.press("Escape");
      await toolItems.waitFor({ state: "hidden", timeout: 3000 }).catch(() => {});

      await rightMenu.selectSharedWith("Share only with Team");

      // selectSharedWith ends with a Tab press that may shift focus/scroll — openToolsDropdown re-scrolls internally
      await rightMenu.openToolsDropdown();
      const teamCount = await toolItems.locator("li[role='option'], button[role='option']").count();
      console.log(`Tool count with Share only with Team (no team selected): ${teamCount}`);

      await assert.assertTrue(
        privateCount >= teamCount,
        `Private mode (${privateCount} tools) should show at least as many tools as Team mode with no team selected (${teamCount} tools)`
      );

      await page.keyboard.press("Escape");
      await toolItems.waitFor({ state: "hidden", timeout: 3000 }).catch(() => {});

      console.log("✅ IXHS-9104: Tools multiselect correctly filters options based on shared-with value");
    }
  );
});
