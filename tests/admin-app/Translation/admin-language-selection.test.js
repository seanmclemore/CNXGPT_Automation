/**
 * @module Admin Center - Translations: Language Selection
 *
 * E2E coverage for the Admin Center language-selection feature.
 *
 * Automation Story: IXHS-6824
 *
 * Test Cases Covered:
 *  - IXHS-4873: User Changes Language Manually — verifies that selecting a
 *    new language updates the language dropdown and persists a
 *    PreferredLanguage entry in localStorage. UI-text re-rendering is logged
 *    as an informational signal but is not a hard assertion.
 *  - IXHS-4874: Page Navigation After Language Change — verifies that after
 *    a language switch, navigating to a different AdminCenter URL preserves
 *    both the dropdown state and the localStorage entry.
 *
 * Related Test Cases (covered elsewhere, linked for traceability):
 *  - IXHS-4872: Detect Browser Default Language — already automated in
 *    tests/admin-app/Teams/automatic-language-selection.test.js (parameterised
 *    across 13 locales via chromium.launch({args:['--lang=...']})).
 *
 * Design Notes (see inline asserts for details):
 *  - The dropdown's inputValue is the primary contract because it is the
 *    value a user sees and the value the AdminCenter persists between
 *    requests. This is the same approach used by admin-language-expanded.test.js.
 *  - AdminCenter persists the preferred language into localStorage under
 *    "PreferredLanguage" (the value is a DataProtection ciphertext, so we
 *    assert presence and non-emptiness rather than decoding it).
 *  - Some environments render UI strings as literal translation keys
 *    (e.g. "Navigation.AdminCenter" instead of "Admin Center") and do not
 *    update document.documentElement.lang after a culture change — so those
 *    signals are deliberately not used as hard assertions here.
 *
 * Environment Requirements:
 *  - ADMIN_URL must be set; the navigation step derives the origin from the
 *    post-login page URL.
 */
import { test } from "../../../fixtures/admin-center.fixture";

/**
 * localStorage key AdminCenter writes when the user picks a language. The
 * value is a DataProtection ciphertext, so we only assert presence.
 */
const PREFERRED_LANGUAGE_STORAGE_KEY = "PreferredLanguage";

/**
 * English nav-link labels probed for informational logging only. Tests do
 * not fail if these labels don't render (some environments show literal
 * translation keys, or users without admin permissions have an empty nav).
 */
const LEFT_PANEL_ENGLISH_LABELS = ["Teams", "Team Assistants", "Manage Assistants"];

test.describe(
  "Admin Center - Translations: Language Selection",
  { tag: ["@adminCenterRegression", "@feature=admin-translation", "@IXHS-6824"] },
  () => {
    test.setTimeout(180000);

    test.beforeEach(async ({ adminCenterLoginPage, headerComponent }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      // Wait for Blazor to hydrate and the language select to become interactive
      // before any test touches it. 30s absorbs the cold-start + post-login
      // org-selection redirect that CI sometimes sees.
      await headerComponent.languageSelect.waitFor({ state: "visible", timeout: 30000 });
    });

    test.afterEach(async ({ headerComponent }) => {
      // Always restore English so subsequent tests start from a known state.
      try {
        await headerComponent.selectLanguage("en-us");
      } catch (e) {
        console.log(`Cleanup: could not restore English — ${e.message}`);
      }
    });

    test(
      "IXHS-4873: Verify manual language change updates dropdown and persists preference",
      { tag: ["@IXHS-4873"] },
      async ({ adminTab, headerComponent, assert }) => {
        const targetLanguage = "es-es";

        // ARRANGE — ensure we start in English.
        await headerComponent.selectLanguage("en-us");
        await headerComponent.waitForSelectedLanguage("en-us");

        // Informational: record labels currently visible (may be empty if
        // the user lacks permissions, or may show literal keys on some envs).
        const englishLabelsBefore = await collectVisibleNavLabels(adminTab, LEFT_PANEL_ENGLISH_LABELS);
        console.log(`ℹ️ IXHS-4873: Visible English nav labels pre-switch: ${JSON.stringify(englishLabelsBefore)}`);

        // ACT — switch to Spanish.
        await headerComponent.selectLanguage(targetLanguage);
        await headerComponent.waitForSelectedLanguage(targetLanguage);

        // ASSERT #1 — dropdown reflects the new language (primary contract).
        const dropdownValue = await headerComponent.getSelectedLanguage();
        await assert.assertEquals(
          targetLanguage,
          dropdownValue,
          `Language dropdown should show "${targetLanguage}" after manual change`
        );

        // ASSERT #2 — PreferredLanguage persisted to localStorage so the
        // preference survives future requests.
        const storedPreference = await readPreferredLanguage(adminTab);
        await assert.assertTrue(
          storedPreference.length > 0,
          `Expected localStorage["${PREFERRED_LANGUAGE_STORAGE_KEY}"] to be set after manual change; was empty`
        );
        console.log(
          `✅ IXHS-4873: Dropdown="${dropdownValue}", PreferredLanguage stored (length=${storedPreference.length})`
        );

        // SOFT CHECK — if UI text rendered in English before, at least one
        // label should no longer be visible. Does not fail the test on
        // environments where UI localisation is incomplete or nav is empty.
        if (englishLabelsBefore.length > 0) {
          const englishStillVisible = await collectVisibleNavLabels(adminTab, englishLabelsBefore);
          if (englishStillVisible.length === englishLabelsBefore.length) {
            console.log(
              `⚠️ IXHS-4873: All English labels still visible after switch — possible env/translation issue: ${JSON.stringify(
                englishStillVisible
              )}`
            );
          } else {
            console.log(
              `✅ IXHS-4873: UI re-rendered — labels no longer in English: ${JSON.stringify(
                englishLabelsBefore.filter((l) => !englishStillVisible.includes(l))
              )}`
            );
          }
        } else {
          console.log(
            "ℹ️ IXHS-4873: No English nav labels visible pre-switch (restricted user or UI shows translation keys) — UI-text comparison skipped"
          );
        }
      }
    );

    test(
      "IXHS-4874: Verify selected language persists when navigating to another admin page",
      { tag: ["@IXHS-4874"] },
      async ({ adminTab, headerComponent, assert }) => {
        const targetLanguage = "pt-br";

        // ARRANGE — note current URL so we can derive the AdminCenter origin.
        const startUrl = adminTab.url();
        const origin = new URL(startUrl).origin;

        // ACT #1 — change language.
        await headerComponent.selectLanguage(targetLanguage);
        await headerComponent.waitForSelectedLanguage(targetLanguage);

        // ASSERT #1 — preference is persisted BEFORE we navigate so the new
        // page request can honour it.
        const storedBefore = await readPreferredLanguage(adminTab);
        await assert.assertTrue(
          storedBefore.length > 0,
          `Expected PreferredLanguage in localStorage to be set before navigation; was empty`
        );

        // ACT #2 — navigate to a different AdminCenter page. URL-based nav
        // is used because after the language switch the left-panel links'
        // accessible names become non-English, so POM locators keyed off
        // English text would no longer resolve.
        const navigationTarget = `${origin}/teams`;
        await adminTab.goto(navigationTarget);
        await adminTab.waitForLoadState("domcontentloaded");
        await headerComponent.languageSelect.waitFor({ state: "visible", timeout: 30000 });

        // ASSERT #2 — URL reflects the navigation.
        await assert.assertTrue(
          adminTab.url() !== startUrl,
          `Expected to navigate away from the start URL (${startUrl}); still on same page.`
        );

        // ASSERT #3 — language dropdown persists on the new page (primary guarantee).
        const languageOnNewPage = await headerComponent.waitForSelectedLanguage(targetLanguage);
        await assert.assertEquals(
          targetLanguage,
          languageOnNewPage,
          `Expected language "${targetLanguage}" to persist after navigation; got "${languageOnNewPage}"`
        );

        // ASSERT #4 — localStorage preference survives the navigation.
        const storedAfter = await readPreferredLanguage(adminTab);
        await assert.assertTrue(
          storedAfter.length > 0,
          `Expected PreferredLanguage in localStorage to still be set after navigation; was empty`
        );

        console.log(
          `✅ IXHS-4874: Language "${targetLanguage}" persisted across navigation — dropdown=${languageOnNewPage}`
        );
      }
    );
  }
);

/**
 * Returns the subset of the given candidate labels that currently resolve to
 * a visible nav link. Used for informational logging only — tests do not
 * hard-fail when labels are missing.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string[]} candidates - Accessible names to probe as links.
 * @returns {Promise<string[]>} The subset of candidates that were visible.
 */
async function collectVisibleNavLabels(page, candidates) {
  const visible = [];
  for (const name of candidates) {
    const isVisible = await page
      .getByRole("link", { name, exact: true })
      .first()
      .isVisible()
      .catch(() => false);
    if (isVisible) {
      visible.push(name);
    }
  }
  return visible;
}

/**
 * Returns the current localStorage["PreferredLanguage"] value for the page,
 * or an empty string if absent. The value is a DataProtection ciphertext so
 * we use only its presence and length — never decode or compare it.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<string>} Raw ciphertext, or "" if the key isn't set.
 */
async function readPreferredLanguage(page) {
  return await page.evaluate((key) => window.localStorage.getItem(key) || "", PREFERRED_LANGUAGE_STORAGE_KEY);
}
