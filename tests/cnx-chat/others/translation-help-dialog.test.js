/**
 * @module Translation — Help Dialog
 *
 * Tests translation of the User Profile Help dialog content.
 *
 * Test Cases Covered:
 * - IXHS-4930: Verify that User Profile Help window is translated
 *
 * Automation Story: IXHS-6721
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6721
 */
import { test } from "../../../fixtures/base.fixture";

const helpDialogTranslations = [
  {
    langCode: "fr-FR",
    langName: "French",
    expected: {
      needAssistance: "Besoin d\u2019aide",
      userGuide: "Guide de l\u2019utilisateur",
      supportTicket: "Ticket de support",
    },
  },
  {
    langCode: "de-DE",
    langName: "German",
    expected: {
      needAssistance: "Benötigen Sie Unterstützung",
      userGuide: "Benutzerhandbuch",
      supportTicket: "Support-Ticket",
    },
  },
];

test.describe.serial("Translation — Help Dialog", { tag: ["@cnxchatRegression", "@feature=translations"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton("no");
  });

  helpDialogTranslations.forEach(({ langCode, langName, expected }) => {
    test(
      `IXHS-4930: Verify Help dialog is translated to ${langName}`,
      { tag: ["@IXHS-4930"] },
      async ({ langHelper, helpDialog, assert }) => {
        // Step 1-2: Go to Settings via User Profile
        // Step 3: Change language
        await langHelper.changeLanguage(langCode);

        // Step 4: Click Help in User Profile
        await helpDialog.open();

        // Step 5: Verify help dialog content is translated
        const dialogText = await helpDialog.getDialogText();

        await assert.assertTextToContain(
          dialogText,
          expected.needAssistance,
          `[${langCode}] "Need assistance?" should be translated`
        );
        await assert.assertTextToContain(
          dialogText,
          expected.userGuide,
          `[${langCode}] "User Guide" should be translated`
        );
        await assert.assertTextToContain(
          dialogText,
          expected.supportTicket,
          `[${langCode}] "Support Ticket" should be translated`
        );

        console.log(`[${langCode}] Help dialog translation verified`);

        // Close help dialog before resetting language
        await helpDialog.close();

        // Reset to English
        await langHelper.changeLanguage("en-US");
      }
    );
  });
});
