/**
 * @module Admin Center: Expanded Language Support
 *
 * Tests for IXHS-7748: AdminCenter | Expand supported languages to align with CNXChatGPT
 *
 * Scenarios covered:
 * - Scenario 1: Language selector displays all supported languages including new ones
 * - Scenario 3: Language preference persists after page refresh
 * - Scenario 4: Switching back to English restores English language
 */
import { test } from "../../../fixtures/admin-center.fixture";

// Full list of all 46 languages as defined in LocalizationService.GetAvailableLocales()
// Source: IXHS-7748 comment (CNXChat_Admin.Services/Utils/LocalizationService.cs)
const ALL_LANGUAGES = [
  // Previously supported
  { value: "en-us", name: "English" },
  { value: "es-es", name: "Español" },
  { value: "fr-fr", name: "Français" },
  { value: "de-de", name: "Deutsch" },
  // New languages added by IXHS-7748
  { value: "en-gb", name: "English (UK)" },
  { value: "ar-eg", name: "العربية" },
  { value: "ar-sa", name: "العربية (السعودية)" },
  { value: "bn-bd", name: "বাংলা" },
  { value: "cs-cz", name: "Čeština" },
  { value: "da-dk", name: "Dansk" },
  { value: "el-gr", name: "Ελληνικά" },
  { value: "fa-ir", name: "فارسی" },
  { value: "fi-fi", name: "Suomi" },
  { value: "fr-ca", name: "Français Canadien" },
  { value: "ha-ng", name: "Hausa" },
  { value: "he-il", name: "עברית" },
  { value: "hi-in", name: "हिन्दी" },
  { value: "hu-hu", name: "Magyar" },
  { value: "id-id", name: "Indonesia" },
  { value: "it-it", name: "Italiano" },
  { value: "ja-jp", name: "日本語" },
  { value: "ko-kr", name: "한국어" },
  { value: "mr-in", name: "मराठी" },
  { value: "ms-my", name: "Bahasa Melayu" },
  { value: "nb-no", name: "Norsk Bokmål" },
  { value: "nl-nl", name: "Nederlands" },
  { value: "pl-pl", name: "Polski" },
  { value: "pt-br", name: "Português Brasileiro" },
  { value: "pt-pt", name: "Português Europeu" },
  { value: "ro-ro", name: "Română" },
  { value: "ru-ru", name: "Русский" },
  { value: "sv-se", name: "Svenska" },
  { value: "sw-ke", name: "Kiswahili" },
  { value: "ta-in", name: "தமிழ்" },
  { value: "te-in", name: "తెలుగు" },
  { value: "th-th", name: "ไทย" },
  { value: "tl-ph", name: "Filipino" },
  { value: "tr-tr", name: "Türkçe" },
  { value: "uk-ua", name: "Українська" },
  { value: "ur-pk", name: "اردو" },
  { value: "vi-vn", name: "Tiếng Việt" },
  { value: "yo-ng", name: "Yorùbá" },
  { value: "zh-hans", name: "中文" },
  { value: "zh-hant", name: "繁體中文" },
  { value: "zu-za", name: "isiZulu" },
];

// Use >= 45 to accommodate minor discrepancies in the comment's count
const MIN_EXPECTED_COUNT = 45;

test.describe.serial(
  "Admin Center - Language Selector: Expanded Language Support",
  { tag: ["@adminCenterRegression", "@feature=admin-translation", "@IXHS-7748"] },
  () => {
    test.beforeEach(async ({ adminCenterLoginPage, headerComponent }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
      // Wait for Blazor to fully hydrate and for any post-login redirects (e.g. org
      // selection in CI) to settle before the test body calls selectLanguage.
      // Without this, waitForNavigation in selectLanguage can catch a trailing
      // redirect from the login flow instead of the actual language-change reload.
      await headerComponent.languageSelect.waitFor({ state: "visible", timeout: 30000 });
    });

    test.afterEach(async ({ headerComponent }) => {
      await headerComponent.selectLanguage("en-us");
    });

    test(
      "IXHS-8467: Verify language selector contains all newly added languages",
      { tag: ["@IXHS-7748", "@IXHS-8467"] },
      async ({ headerComponent, assert }) => {
        const count = await headerComponent.getLanguageOptionCount();
        await assert.assertTrue(
          count >= MIN_EXPECTED_COUNT,
          `Expected at least ${MIN_EXPECTED_COUNT} language options, found ${count}`
        );
        console.log(`Language option count: ${count}`);

        const options = await headerComponent.getAllLanguageOptions();
        for (const lang of ALL_LANGUAGES) {
          await assert.assertTrue(
            options.includes(lang.value),
            `Expected language "${lang.value}" (${lang.name}) to be present in the dropdown`
          );
        }
      }
    );

    for (const lang of [
      { value: "pt-br", name: "Português Brasileiro", tc: "IXHS-8468" },
      { value: "ja-jp", name: "日本語", tc: "IXHS-8469" },
      { value: "ko-kr", name: "한국어", tc: "IXHS-8470" },
      { value: "zh-hans", name: "中文", tc: "IXHS-8472" },
      { value: "it-it", name: "Italiano", tc: "IXHS-8473" },
    ]) {
      test(
        `${lang.tc}: Verify language preference persists after page reload — ${lang.name}`,
        { tag: ["@IXHS-7748", "@IXHS-8474", "@IXHS-4874", `@${lang.tc}`] },
        async ({ adminTab, headerComponent, assert }) => {
          await headerComponent.selectLanguage(lang.value);
          const selectedBefore = await headerComponent.waitForSelectedLanguage(lang.value);
          await assert.assertEquals(lang.value, selectedBefore, `Expected "${lang.value}" to be selected`);

          await adminTab.reload();
          await adminTab.waitForLoadState("domcontentloaded");

          const selectedAfter = await headerComponent.waitForSelectedLanguage(lang.value);
          await assert.assertEquals(
            lang.value,
            selectedAfter,
            `Expected language "${lang.value}" (${lang.name}) to persist after page reload`
          );
          console.log(`Language "${lang.value}" persisted after reload`);
        }
      );
    }

    test(
      "IXHS-8475: Verify switching back to English restores English language",
      { tag: ["@IXHS-7748", "@IXHS-4515", "@IXHS-4873", "@IXHS-8475", "@admincenter-release-2.0"] },
      async ({ headerComponent, assert }) => {
        await headerComponent.selectLanguage("pt-br");
        const intermediate = await headerComponent.waitForSelectedLanguage("pt-br");
        await assert.assertEquals("pt-br", intermediate, 'Expected "pt-br" to be selected');

        await headerComponent.selectLanguage("en-us");
        const restored = await headerComponent.waitForSelectedLanguage("en-us");
        await assert.assertEquals("en-us", restored, 'Expected "en-us" to be restored after switching back to English');
        console.log("Language successfully switched back to English");
      }
    );
  }
);
