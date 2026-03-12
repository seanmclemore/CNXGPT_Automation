import { test } from "../../../fixtures/base.fixture";
import { expect } from "@playwright/test";
import { readFileSync } from "fs";
import { parseTranslationFile } from "../../../utils/translation-parser.js";

import {
  resolveTranslations,
  createTranslationsTempDir,
  cleanupTranslationsDir,
} from "../../../utils/fetch-translations.js";

// Populated in test.beforeAll (async to support fetching from git server)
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

test.describe("CNXChat - Language Preference", { tag: ["@cnxchatRegression", "@feature=translations"] }, () => {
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

  test("should validate translations across settings, UI, builder, and chat for all languages", async ({
    page,
    loginPage,
    assistantLibrary,
    rightMenu,
    langHelper,
  }) => {
    // --- Login once ---
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton("no");

    // --- Create a single test assistant in English ---
    const assistantName = `LangTest ${Date.now().toString(36)}`;
    console.log(`Creating test assistant: ${assistantName}`);
    await assistantLibrary.navigateToLibrary();
    await rightMenu.openCreateAssistantForm();

    const toastText = await rightMenu.fillAndSubmitAssistantForm({
      name: assistantName,
      description: "Language preference test assistant",
      instructions: "You are a helpful assistant. Always respond in the same language as the user's message.",
    });
    console.log(`Toast message: ${toastText}`);
    expect(toastText).toContain(assistantName);

    await langHelper.closeDialog();
    console.log(`Assistant "${assistantName}" created successfully`);

    // --- For each language, run all validations ---
    for (const [langCode, langInfo] of Object.entries(languages)) {
      const translations = parseTranslationFile(langCode, translationsDir);
      console.log(`\n[${langCode}] ===== Testing ${langInfo.name} =====`);

      // Use our helper for language change (handles RTL re-render + X button close)
      await langHelper.changeLanguage(langCode, translations);

      // ---- Settings labels (reopen settings to verify) ----
      console.log(`[${langCode}] Verifying settings labels...`);
      await langHelper.openSettings();

      const generalKey = "com_nav_setting_general";
      const { expected: expectedGeneral, isFallback: generalFallback } = getExpectedTranslation(
        translations,
        generalKey
      );

      if (expectedGeneral) {
        const generalTab = page.locator("[role='tablist'] button", {
          hasText: expectedGeneral,
        });
        await expect(generalTab).toBeVisible({ timeout: 5000 });
        if (generalFallback && langCode !== "en-US") {
          expect
            .soft(
              false,
              `[${langCode}] ${generalKey}: expected translation but got English fallback "${expectedGeneral}"`
            )
            .toBeTruthy();
        }
      }

      const langKey = "com_nav_language";
      const { expected: expectedLang, isFallback: langFallback } = getExpectedTranslation(translations, langKey);

      if (expectedLang) {
        const langLabel = langHelper.langSelectorContainer.locator("div", {
          hasText: expectedLang,
        });
        await expect(langLabel.first()).toBeVisible({ timeout: 5000 });
        if (langFallback && langCode !== "en-US") {
          expect
            .soft(false, `[${langCode}] ${langKey}: expected translation but got English fallback "${expectedLang}"`)
            .toBeTruthy();
        }
      }

      await langHelper.closeDialog();
      console.log(`[${langCode}] Settings labels verified`);

      // ---- Main UI strings ----
      console.log(`[${langCode}] Verifying UI strings...`);

      const newChatKey = "com_ui_new_conversation";
      const { expected: expectedNewChat } = getExpectedTranslation(translations, newChatKey);
      if (expectedNewChat) {
        const newChatBtn = page.getByTestId("new-conversation-button");
        await expect(newChatBtn).toContainText(expectedNewChat, { timeout: 5000 });
      }

      await assistantLibrary.navigateToLibrary();

      const searchKey = "com_ui_assistant_search";
      const { expected: expectedSearch } = getExpectedTranslation(translations, searchKey);
      if (expectedSearch) {
        const searchInput = page.getByTestId("search-bar-input");
        await expect(searchInput).toHaveAttribute("placeholder", expectedSearch, {
          timeout: 5000,
        });
      }

      const createAssistantKey = "com_ui_create_assistant";
      const { expected: expectedCreateAssistant } = getExpectedTranslation(translations, createAssistantKey);
      if (expectedCreateAssistant) {
        const createBtn = page.getByTestId("create-assistant-button");
        await expect(createBtn).toContainText(expectedCreateAssistant, { timeout: 5000 });
      }

      console.log(`[${langCode}] UI strings verified`);

      // ---- Builder labels ----
      console.log(`[${langCode}] Verifying builder labels...`);
      await rightMenu.openCreateAssistantForm();

      const labelChecks = [
        { key: "com_ui_name", testId: "assistant-name-label" },
        { key: "com_ui_description", testId: "assistant-description-label" },
        { key: "com_ui_instructions", testId: "assistant-instructions-label" },
        { key: "com_ui_cancel", testId: "create-cancel-button" },
      ];

      for (const { key, testId } of labelChecks) {
        const { expected } = getExpectedTranslation(translations, key);
        if (expected) {
          await expect(page.getByTestId(testId)).toContainText(expected, { timeout: 5000 });
        }
      }

      await rightMenu.closeCreateAssistantForm();
      console.log(`[${langCode}] Builder labels verified`);

      // ---- Chat response (use shared components — proven to work) ----
      console.log(`[${langCode}] Verifying chat response...`);
      await assistantLibrary.selectAssistantFromLibrary(assistantName);

      const testMessage =
        langCode === "en-US"
          ? "Say hello in one short sentence."
          : `Say hello in ${langInfo.name} in one short sentence.`;

      await langHelper.sendMessage(testMessage);

      try {
        const responseText = await langHelper.getAnyContentFromChatResponse(assistantName);
        console.log(`[${langCode}] Assistant response: ${responseText?.substring(0, 80)}...`);
        expect.soft(responseText?.length > 0, `[${langCode}] Expected non-empty assistant response`).toBeTruthy();
      } catch (chatError) {
        console.warn(`[${langCode}] Chat response failed: ${chatError.message}`);
        expect.soft(false, `[${langCode}] Chat response collection failed: ${chatError.message}`).toBeTruthy();
      }

      console.log(`[${langCode}] ===== ${langInfo.name} complete =====`);
    }

    // --- Clean up — delete the test assistant ---
    console.log(`Cleaning up test assistant: ${assistantName}`);
    await langHelper.changeLanguage("en-US");
    await assistantLibrary.deleteAssistant(assistantName);
    console.log(`Assistant "${assistantName}" deleted`);
  });
});
