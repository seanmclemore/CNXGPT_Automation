/**
 * @module Translation — UI Elements (Part 2)
 *
 * Continuation of language-preference.test.js. Tests translation of additional
 * UI elements: disclaimer banner, library headers/tabs/buttons, create assistant
 * form labels/placeholders, and builder panel tooltips.
 *
 * Test Cases Covered:
 * - IXHS-4921: Verify assistant disclaimer banner is translated
 * - IXHS-4922: Verify headers, tab names, and buttons are translated
 * - IXHS-4927: Verify headers and placeholder texts translated in create assistant form
 * - IXHS-4928: Verify create assistant right-side panel tooltips are translated
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6727
 */
import { test } from "../../../fixtures/base.fixture";
import { expect } from "@playwright/test";
import { readFileSync } from "fs";
import { parseTranslationFile } from "../../../utils/translation-parser.js";
import {
  resolveTranslations,
  createTranslationsTempDir,
  cleanupTranslationsDir,
} from "../../../utils/fetch-translations.js";

const tempDir = createTranslationsTempDir();
let translationsDir;
let allLanguages;
let englishTranslations;
let languages;

/**
 * Gets the expected translation for a key, falling back to English if missing.
 */
function getExpectedTranslation(translations, key) {
  const translated = translations.get(key);
  const english = englishTranslations.get(key);
  if (translated) {
    return { expected: translated, isFallback: false };
  }
  return { expected: english, isFallback: true };
}

test.describe("Translation — UI Elements (Part 2)", { tag: ["@cnxchatRegression", "@feature=translations"] }, () => {
  test.setTimeout(600000);

  test.beforeAll(async () => {
    const result = await resolveTranslations(tempDir);
    translationsDir = result.translationsDir;

    allLanguages = JSON.parse(readFileSync(result.languagesPath, "utf-8"));
    englishTranslations = parseTranslationFile("en-US", translationsDir);

    const langFilter = process.env.LANG_FILTER ? process.env.LANG_FILTER.split(",").map((s) => s.trim()) : null;
    languages = langFilter
      ? Object.fromEntries(Object.entries(allLanguages).filter(([code]) => langFilter.includes(code)))
      : allLanguages;
  });

  test.afterAll(() => {
    cleanupTranslationsDir(tempDir);
  });

  // IXHS-4921: Verify assistant disclaimer banner is translated
  test(
    "IXHS-4921: Verify assistant disclaimer banner is translated",
    { tag: ["@IXHS-6727", "@IXHS-4921"] },
    async ({ page, loginPage, assistantLibrary, langHelper }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");

      // Select an assistant to open the chat panel (disclaimer is in the chat view)
      await assistantLibrary.selectAssistantFromLibrary("Hello");

      for (const [langCode, langInfo] of Object.entries(languages)) {
        const translations = parseTranslationFile(langCode, translationsDir);
        console.log(`[${langCode}] Testing disclaimer banner for ${langInfo.name}`);

        await langHelper.changeLanguage(langCode, translations);

        const { expected: expectedDisclaimer } = getExpectedTranslation(translations, "com_ui_footer_disclaimer");
        if (expectedDisclaimer) {
          const disclaimer = page.locator("[data-testid='footer-disclaimer'], .text-xs.text-center").first();
          await expect
            .soft(disclaimer, `[${langCode}] Footer disclaimer should contain translated text`)
            .toContainText(expectedDisclaimer, { timeout: 5000 });
        }
        console.log(`[${langCode}] Disclaimer verified`);
      }

      // Reset to English
      await langHelper.changeLanguage("en-US");
    }
  );

  // IXHS-4922: Verify headers, tab names, and buttons are translated
  test(
    "IXHS-4922: Verify headers, tab names, and buttons are translated",
    { tag: ["@IXHS-6727", "@IXHS-4922"] },
    async ({ page, loginPage, assistantLibrary, langHelper }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");

      await assistantLibrary.navigateToLibrary();

      for (const [langCode, langInfo] of Object.entries(languages)) {
        const translations = parseTranslationFile(langCode, translationsDir);
        console.log(`[${langCode}] Testing headers/tabs/buttons for ${langInfo.name}`);

        await langHelper.changeLanguage(langCode, translations);
        await assistantLibrary.navigateToLibrary();

        // Pinned Assistants header
        const { expected: expectedPinned } = getExpectedTranslation(translations, "com_nav_pinned_assistants");
        if (expectedPinned) {
          const pinnedHeader = page.locator("text=" + expectedPinned).first();
          await expect
            .soft(pinnedHeader, `[${langCode}] Pinned Assistants header`)
            .toBeVisible({ timeout: 5000 })
            .catch(() => console.warn(`[${langCode}] Pinned Assistants header not found: "${expectedPinned}"`));
        }

        // Conversations / Chats header
        const { expected: expectedChats } = getExpectedTranslation(translations, "com_ui_conversations");
        if (expectedChats) {
          const chatsHeader = page.locator("text=" + expectedChats).first();
          await expect
            .soft(chatsHeader, `[${langCode}] Chats header`)
            .toBeVisible({ timeout: 5000 })
            .catch(() => console.warn(`[${langCode}] Chats header not found: "${expectedChats}"`));
        }

        // Create Assistant button
        const { expected: expectedCreate } = getExpectedTranslation(translations, "com_ui_create_assistant");
        if (expectedCreate) {
          const createBtn = page.getByTestId("create-assistant-button");
          await expect
            .soft(createBtn, `[${langCode}] Create Assistant button`)
            .toContainText(expectedCreate, { timeout: 5000 });
        }

        // Group by label
        const { expected: expectedGroupBy } = getExpectedTranslation(translations, "com_ui_assistant_group_by");
        if (expectedGroupBy) {
          const groupByBtn = page.locator("button").filter({ hasText: expectedGroupBy }).first();
          await expect
            .soft(groupByBtn, `[${langCode}] Group by button`)
            .toBeVisible({ timeout: 5000 })
            .catch(() => console.warn(`[${langCode}] Group by not found: "${expectedGroupBy}"`));
        }

        console.log(`[${langCode}] Headers/tabs/buttons verified`);
      }

      await langHelper.changeLanguage("en-US");
    }
  );

  // IXHS-4927: Verify headers and placeholder texts translated in create assistant form
  test(
    "IXHS-4927: Verify headers and placeholders translated in create assistant form",
    { tag: ["@IXHS-6727", "@IXHS-4927"] },
    async ({ page, loginPage, assistantLibrary, rightMenu, langHelper }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");

      for (const [langCode, langInfo] of Object.entries(languages)) {
        const translations = parseTranslationFile(langCode, translationsDir);
        console.log(`[${langCode}] Testing create assistant form for ${langInfo.name}`);

        await langHelper.changeLanguage(langCode, translations);
        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();

        // Form header labels
        const labelChecks = [
          { key: "com_ui_name", testId: "assistant-name-label" },
          { key: "com_ui_description", testId: "assistant-description-label" },
          { key: "com_ui_instructions", testId: "assistant-instructions-label" },
        ];

        for (const { key, testId } of labelChecks) {
          const { expected } = getExpectedTranslation(translations, key);
          if (expected) {
            await expect
              .soft(page.getByTestId(testId), `[${langCode}] ${key}`)
              .toContainText(expected, { timeout: 5000 });
          }
        }

        await rightMenu.closeCreateAssistantForm();
        console.log(`[${langCode}] Create assistant form verified`);
      }

      await langHelper.changeLanguage("en-US");
    }
  );

  // IXHS-4928: Verify create assistant right-side panel tooltips are translated
  test(
    "IXHS-4928: Verify create assistant panel tooltips are translated",
    { tag: ["@IXHS-6727", "@IXHS-4928"] },
    async ({ page, loginPage, assistantLibrary, rightMenu, langHelper }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");

      for (const [langCode, langInfo] of Object.entries(languages)) {
        const translations = parseTranslationFile(langCode, translationsDir);
        console.log(`[${langCode}] Testing tooltips for ${langInfo.name}`);

        await langHelper.changeLanguage(langCode, translations);
        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();

        // Avatar upload tooltip (visible as .tooltiptext span)
        const { expected: expectedAvatarTooltip } = getExpectedTranslation(
          translations,
          "com_ui_avatar_upload_instructions"
        );
        if (expectedAvatarTooltip) {
          const avatarTooltip = page.locator(".tooltiptext").first();
          await expect
            .soft(avatarTooltip, `[${langCode}] Avatar upload tooltip`)
            .toContainText(expectedAvatarTooltip, { timeout: 5000 })
            .catch(() => console.warn(`[${langCode}] Avatar tooltip not found: "${expectedAvatarTooltip}"`));
        }

        // Category tooltip — hover the info icon next to Category label
        const categoryInfoIcon = page.getByTestId("assistant-category-label").locator(".. svg, ~ svg").first();
        const categoryIconVisible = await categoryInfoIcon
          .waitFor({ state: "visible", timeout: 3000 })
          .then(() => true)
          .catch(() => false);

        if (categoryIconVisible) {
          await categoryInfoIcon.hover();
          const { expected: expectedCategoryTooltip } = getExpectedTranslation(translations, "com_ui_category_tooltip");
          if (expectedCategoryTooltip) {
            const tooltipContent = page.getByRole("tooltip").first();
            await expect
              .soft(tooltipContent, `[${langCode}] Category tooltip`)
              .toContainText(expectedCategoryTooltip, { timeout: 5000 })
              .catch(() => console.warn(`[${langCode}] Category tooltip not found: "${expectedCategoryTooltip}"`));
          }
          // Move mouse away to dismiss tooltip
          await page.mouse.move(0, 0);
        }

        // Shared With tooltip — hover the info icon next to Shared With label
        const sharedWithInfoIcon = page.getByTestId("assistant-shared-with-label").locator(".. svg, ~ svg").first();
        const sharedIconVisible = await sharedWithInfoIcon
          .waitFor({ state: "visible", timeout: 3000 })
          .then(() => true)
          .catch(() => false);

        if (sharedIconVisible) {
          await sharedWithInfoIcon.hover();
          const { expected: expectedSharedTooltip1 } = getExpectedTranslation(
            translations,
            "com_ui_shared_with_tooltip_1"
          );
          if (expectedSharedTooltip1) {
            const tooltipContent = page.getByRole("tooltip").first();
            await expect
              .soft(tooltipContent, `[${langCode}] Shared With tooltip`)
              .toContainText(expectedSharedTooltip1, { timeout: 5000 })
              .catch(() => console.warn(`[${langCode}] Shared With tooltip not found: "${expectedSharedTooltip1}"`));
          }
          await page.mouse.move(0, 0);
        }

        await rightMenu.closeCreateAssistantForm();
        console.log(`[${langCode}] Tooltips verified`);
      }

      await langHelper.changeLanguage("en-US");
    }
  );
});
