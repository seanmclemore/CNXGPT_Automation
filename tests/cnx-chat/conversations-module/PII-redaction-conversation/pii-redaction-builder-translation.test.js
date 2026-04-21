/**
 * @module PII Redaction — Builder UI Translations
 *
 * Verifies that the PII redaction section of the assistant builder panel
 * displays the correct translated text strings for English and French.
 *
 * Required environment flags:
 *   ENABLE_ASSISTANT_LEVEL_PII_REDACTION=true
 *   TRANSLATION_PAT — Azure DevOps PAT for fetching translation files
 *
 * Automation Story: IXHS-6673
 *
 * Test Cases Covered:
 *  - IXHS-4069: PII redaction section text strings are translated in English
 *  - IXHS-4070: PII redaction section text strings are translated in French
 */
import { test } from "../../../../fixtures/base.fixture";
import { expect } from "@playwright/test";
import { parseTranslationFile } from "../../../../utils/translation-parser.js";
import {
  resolveTranslations,
  createTranslationsTempDir,
  cleanupTranslationsDir,
} from "../../../../utils/fetch-translations.js";

const tempDir = createTranslationsTempDir();
let translationsDir;
let englishTranslations;

function getExpectedTranslation(translations, key) {
  const translated = translations.get(key);
  const english = englishTranslations.get(key);
  if (translated) {
    return { expected: translated, isFallback: false };
  }
  return { expected: english, isFallback: true };
}

test.describe(
  "PII Redaction — Builder UI Translations",
  { tag: ["@feature=PII-redaction", "@cnxchatRegression", "@cnxchat-pii-redaction"] },
  () => {
    test.setTimeout(120000);

    test.beforeAll(async () => {
      const result = await resolveTranslations(tempDir);
      translationsDir = result.translationsDir;
      englishTranslations = parseTranslationFile("en-US", translationsDir);
    });

    test.afterAll(() => {
      cleanupTranslationsDir(tempDir);
    });

    test(
      "IXHS-4069: PII redaction section in assistant builder shows English translations",
      { tag: ["@IXHS-6673", "@IXHS-4069"] },
      async ({ page, loginPage, assistantLibrary, rightMenu }) => {
        const translations = parseTranslationFile("en-US", translationsDir);

        await loginPage.navigateToLogin();
        await loginPage.tryClickSignInButton("no");
        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();
        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));

        const { expected: expectedPrivacy } = getExpectedTranslation(
          translations,
          "com_assistants_settings_and_privacy"
        );
        if (expectedPrivacy) {
          await expect
            .soft(page.getByTestId("settings_and_privacy-label"), "[en-US] Settings & Privacy label")
            .toContainText(expectedPrivacy, { timeout: 5000 });
        }

        const { expected: expectedPiiTitle } = getExpectedTranslation(translations, "com_assistants_pii_redaction");
        if (expectedPiiTitle) {
          await expect
            .soft(page.getByTestId("piiRedaction-label"), "[en-US] PII Redaction label")
            .toContainText(expectedPiiTitle, { timeout: 5000 });
        }

        // PII toggle is ON by default — verify enabled info text
        const { expected: expectedEnabledInfo } = getExpectedTranslation(
          translations,
          "com_assistants_pii_redaction_enabled_info"
        );
        if (expectedEnabledInfo) {
          await expect
            .soft(page.getByTestId("assistant-pii_redaction_enabled_info"), "[en-US] PII enabled info text")
            .toContainText(expectedEnabledInfo.substring(0, 40), { timeout: 5000 });
        }

        // Toggle PII off to expose disabled-state strings
        const ariaChecked = await rightMenu.piiRedactionToggle.getAttribute("aria-checked");
        if (ariaChecked === "true") {
          await rightMenu.piiRedactionToggle.click();
        }
        await rightMenu.piiRedactionReasonInput.waitFor({ state: "visible", timeout: 5000 }).catch(() => {});

        const { expected: expectedDisabledInfo } = getExpectedTranslation(
          translations,
          "com_assistants_pii_redaction_disabled_info"
        );
        if (expectedDisabledInfo) {
          await expect
            .soft(page.getByTestId("assistant-pii_redaction_disabled_info"), "[en-US] PII disabled info text")
            .toContainText(expectedDisabledInfo.substring(0, 40), { timeout: 5000 });
        }

        const { expected: expectedPlaceholder } = getExpectedTranslation(
          translations,
          "com_assistants_pii_redaction_off_reason_placeholder"
        );
        if (expectedPlaceholder) {
          const placeholder = await page
            .getByTestId("assistant-pii_redaction_off_reason-textarea")
            .getAttribute("placeholder");
          expect.soft(placeholder, "[en-US] PII reason placeholder").toContain(expectedPlaceholder.substring(0, 30));
        }

        console.log("✅ IXHS-4069: PII redaction section strings verified in English");
        await rightMenu.closeCreateAssistantForm();
      }
    );

    test(
      "IXHS-4070: PII redaction section in assistant builder shows French translations",
      { tag: ["@IXHS-6673", "@IXHS-4070"] },
      async ({ page, loginPage, assistantLibrary, rightMenu, langHelper }) => {
        const translations = parseTranslationFile("fr-FR", translationsDir);

        await loginPage.navigateToLogin();
        await loginPage.tryClickSignInButton("no");
        await langHelper.changeLanguage("fr-FR", translations);
        await assistantLibrary.navigateToLibrary();
        await rightMenu.openCreateAssistantForm();
        await rightMenu.assistantPanelForm.evaluate((el) => el.scrollTo(0, el.scrollHeight));

        const { expected: expectedPrivacy, isFallback: privacyFallback } = getExpectedTranslation(
          translations,
          "com_assistants_settings_and_privacy"
        );
        if (expectedPrivacy) {
          await expect
            .soft(page.getByTestId("settings_and_privacy-label"), "[fr-FR] Settings & Privacy label")
            .toContainText(expectedPrivacy, { timeout: 5000 });
          if (!privacyFallback) {
            console.log(`[fr-FR] Settings & Privacy → "${expectedPrivacy}"`);
          }
        }

        const { expected: expectedPiiTitle, isFallback: titleFallback } = getExpectedTranslation(
          translations,
          "com_assistants_pii_redaction"
        );
        if (expectedPiiTitle) {
          await expect
            .soft(page.getByTestId("piiRedaction-label"), "[fr-FR] PII Redaction label")
            .toContainText(expectedPiiTitle, { timeout: 5000 });
          if (!titleFallback) {
            console.log(`[fr-FR] PII Redaction → "${expectedPiiTitle}"`);
          }
        }

        // PII toggle is ON by default — verify enabled info text in French
        const { expected: expectedEnabledInfo } = getExpectedTranslation(
          translations,
          "com_assistants_pii_redaction_enabled_info"
        );
        if (expectedEnabledInfo) {
          await expect
            .soft(page.getByTestId("assistant-pii_redaction_enabled_info"), "[fr-FR] PII enabled info text")
            .toContainText(expectedEnabledInfo.substring(0, 40), { timeout: 5000 });
        }

        // Toggle PII off to expose disabled-state strings in French
        const ariaChecked = await rightMenu.piiRedactionToggle.getAttribute("aria-checked");
        if (ariaChecked === "true") {
          await rightMenu.piiRedactionToggle.click();
        }
        await rightMenu.piiRedactionReasonInput.waitFor({ state: "visible", timeout: 5000 }).catch(() => {});

        const { expected: expectedDisabledInfo } = getExpectedTranslation(
          translations,
          "com_assistants_pii_redaction_disabled_info"
        );
        if (expectedDisabledInfo) {
          await expect
            .soft(page.getByTestId("assistant-pii_redaction_disabled_info"), "[fr-FR] PII disabled info text")
            .toContainText(expectedDisabledInfo.substring(0, 40), { timeout: 5000 });
        }

        const { expected: expectedPlaceholder } = getExpectedTranslation(
          translations,
          "com_assistants_pii_redaction_off_reason_placeholder"
        );
        if (expectedPlaceholder) {
          const placeholder = await page
            .getByTestId("assistant-pii_redaction_off_reason-textarea")
            .getAttribute("placeholder");
          expect.soft(placeholder, "[fr-FR] PII reason placeholder").toContain(expectedPlaceholder.substring(0, 30));
        }

        console.log("✅ IXHS-4070: PII redaction section strings verified in French");
        await rightMenu.closeCreateAssistantForm();
        await langHelper.changeLanguage("en-US");
      }
    );
  }
);
