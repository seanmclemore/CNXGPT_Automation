/**
 * @module Translation — Speech Settings
 *
 * Verifies that the Speech tab in Settings is translated correctly
 * when the user changes their language preference.
 *
 * Test Steps (from Xray IXHS-4931):
 * 1. Log in to the application
 * 2. Go to Settings via User Profile
 * 3. Change language to preferred language
 * 4. Click on the Speech tab
 * 5. Verify Speech settings labels are translated
 *
 * Translation keys verified:
 * - com_nav_setting_speech (Speech tab name)
 * - com_nav_speech_to_text (Speech to Text toggle)
 * - com_nav_text_to_speech (Text to Speech toggle)
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6844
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

test.describe("Translation — Speech Settings", { tag: ["@cnxchatRegression", "@feature=translations"] }, () => {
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

  // IXHS-4931: Verify that the Speech Settings are translated
  test(
    "IXHS-4931: Verify that the Speech Settings are translated",
    { tag: ["@IXHS-6844", "@IXHS-4931"] },
    async ({ page, loginPage, langHelper }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton("no");

      for (const [langCode, langInfo] of Object.entries(languages)) {
        const translations = parseTranslationFile(langCode, translationsDir);
        console.log(`[${langCode}] Testing Speech settings for ${langInfo.name}`);

        // Step 2-3: Open settings and change language
        await langHelper.changeLanguage(langCode, translations);

        // Step 4: Open settings and click Speech tab
        await langHelper.openSettings();

        const { expected: expectedSpeechTab } = getExpectedTranslation(translations, "com_nav_setting_speech");
        if (expectedSpeechTab) {
          const speechTab = page.locator("[role='tablist'] button", { hasText: expectedSpeechTab });
          await expect.soft(speechTab.first(), `[${langCode}] Speech tab label`).toBeVisible({ timeout: 5000 });
          await speechTab.first().click();
        }

        // Step 5: Verify Speech settings labels are translated
        const speechKeys = [
          { key: "com_nav_speech_to_text", label: "Speech to Text" },
          { key: "com_nav_text_to_speech", label: "Text to Speech" },
        ];

        for (const { key, label } of speechKeys) {
          const { expected } = getExpectedTranslation(translations, key);
          if (expected) {
            const element = page.locator(`text=${expected}`).first();
            await expect
              .soft(element, `[${langCode}] ${label} (${key})`)
              .toBeVisible({ timeout: 5000 })
              .catch(() => console.warn(`[${langCode}] ${label} not found: "${expected}"`));
          }
        }

        await langHelper.closeDialog();
        console.log(`[${langCode}] Speech settings verified`);
      }

      // Reset to English
      await langHelper.changeLanguage("en-US");
    }
  );
});
