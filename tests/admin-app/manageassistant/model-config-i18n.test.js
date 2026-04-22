/**
 * @module AdminCenter — Model Config i18n
 *
 * AdminCenter displays model names only (no description field is rendered).
 * This test verifies that the model name values shown in the #model select on the
 * Add/Edit Assistant form are human-readable strings and do not accidentally expose
 * raw i18n translation keys (e.g. modelConfig.gpt4o.description).
 *
 * Automation Story: IXHS-8055
 *
 * Test Cases Covered:
 *  - IXHS-8818: Verify AdminCenter does not display raw translation key strings
 */
import { test } from "../../../fixtures/admin-center.fixture";

/** Pattern that identifies an unresolved i18n key produced by this feature. */
const RAW_I18N_KEY_PATTERN = /modelConfig\.[a-zA-Z0-9]+\.description/;

test.describe(
  "AdminCenter — Model Config i18n",
  { tag: ["@adminCenterRegression", "@feature=model-config-i18n"] },
  () => {
    test.setTimeout(120000);

    test.beforeEach(async ({ adminCenterLoginPage }) => {
      await adminCenterLoginPage.navigateToAdminLogin();
    });

    test(
      "IXHS-8818: Verify AdminCenter does not display raw translation key strings",
      { tag: ["@IXHS-8055"] },
      async ({ adminCenterLeftPanel, manageAssistantPage, addAssistantPage, assert }) => {
        // Navigate to Manage Assistants then open the Add Assistant form
        await adminCenterLeftPanel.clickOnManageAssistantMenu();

        await manageAssistantPage.addAssistantBtn.waitFor({ state: "visible" });
        await manageAssistantPage.addAssistantBtn.click();

        // The #model select shows model names — descriptions are not rendered in AdminCenter
        await addAssistantPage.model.waitFor({ state: "visible" });

        const optionTexts = await addAssistantPage.model.locator("option").allInnerTexts();
        await assert.assertArrayLengthGreaterThan(optionTexts, 0);

        for (const optionText of optionTexts) {
          const trimmed = optionText.trim();
          if (!trimmed) {
            continue;
          }
          await assert.assertFalse(
            RAW_I18N_KEY_PATTERN.test(trimmed),
            `Model option "${trimmed}" must be a human-readable name, not a raw i18n key`
          );
        }

        console.log(`✅ IXHS-8818: All ${optionTexts.length} model name options are human-readable — no raw i18n keys`);
      }
    );
  }
);
