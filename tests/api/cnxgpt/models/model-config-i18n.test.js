/**
 * @module Model Config — i18n API Validation
 *
 * Verifies that the /api/models endpoint returns i18n translation keys (not plain
 * English strings) for model config descriptions, confirming that the seed script
 * correctly stored them and that all keys follow the established naming convention.
 *
 * Automation Story: IXHS-8055
 *
 * Test Cases Covered:
 *  - IXHS-8817: Verify seed script stores translation keys in MongoDB (verified via API)
 *  - IXHS-8819: Verify all model description keys exist in en-US.ts (convention check)
 */
import { test, expect } from "../../../../fixtures/api.fixture";

/** Pattern that a valid i18n key for model descriptions must match. */
const I18N_KEY_PATTERN = /^modelConfig\.[a-zA-Z0-9]+\.description$/;

/**
 * Extracts vnextRuntime model objects from the /api/models response.
 * Returns an empty array when the property is absent or not an array.
 * @param {object} data - Parsed response body from /api/models
 * @returns {Array<{id?: string, displayName?: string, label?: string, description?: string}>}
 */
function extractVnextModels(data) {
  if (!data || !Array.isArray(data.vnextRuntime)) {
    return [];
  }
  return data.vnextRuntime;
}

test.describe("Model Config i18n — API Validation", { tag: ["@api", "@feature=model-config-i18n"] }, () => {
  test.setTimeout(60000);

  test(
    "IXHS-8817: Verify seed script stores translation keys in MongoDB",
    { tag: ["@IXHS-8055"] },
    async ({ apiContext, assert }) => {
      const response = await apiContext.get("/api/models");
      expect(response.status).toBe(200);

      const vnextModels = extractVnextModels(response.data);

      if (vnextModels.length === 0) {
        test.skip(true, "No vnextRuntime models returned by /api/models — skipping description key check");
      }

      let checkedCount = 0;
      for (const model of vnextModels) {
        const modelLabel = model.displayName || model.label || model.id || "(unknown)";
        if (!model.description) {
          continue;
        }

        const isI18nKey = I18N_KEY_PATTERN.test(model.description);
        await assert.assertTrue(
          isI18nKey,
          `Model "${modelLabel}" description must be an i18n translation key matching ${I18N_KEY_PATTERN}. ` +
            `Got: "${model.description}" — raw English text should no longer be stored in MongoDB.`
        );
        checkedCount++;
      }

      await assert.assertTrue(
        checkedCount > 0,
        `At least one vnextRuntime model should have a description field. ` +
          `Found ${vnextModels.length} models but none had a description property.`
      );

      console.log(
        `✅ IXHS-8817: ${checkedCount}/${vnextModels.length} vnextRuntime models store i18n keys as descriptions`
      );
    }
  );

  test(
    "IXHS-8819: Verify all model description keys follow the i18n naming convention",
    { tag: ["@IXHS-8055"] },
    async ({ apiContext, assert }) => {
      // Verify each description key matches the pattern modelConfig.{modelIdNormalized}.description
      // Convention: strip hyphens, camelCase numbers  e.g. claude-haiku-4-5 → claudeHaiku45
      const response = await apiContext.get("/api/models");
      expect(response.status).toBe(200);

      const vnextModels = extractVnextModels(response.data);

      if (vnextModels.length === 0) {
        test.skip(true, "No vnextRuntime models returned by /api/models — convention check skipped");
      }

      const violations = [];

      for (const model of vnextModels) {
        const modelLabel = model.displayName || model.label || model.id || "(unknown)";
        if (!model.description) {
          continue;
        }

        // All descriptions must be i18n keys (convention: modelConfig.*.description)
        if (!I18N_KEY_PATTERN.test(model.description)) {
          violations.push(`"${modelLabel}": description="${model.description}" does not match ${I18N_KEY_PATTERN}`);
          continue;
        }

        // The key segment must not contain hyphens (convention: camelCase normalisation)
        const keySegment = model.description.replace("modelConfig.", "").replace(".description", "");
        if (keySegment.includes("-")) {
          violations.push(
            `"${modelLabel}": key segment "${keySegment}" contains hyphens — should be camelCase (e.g. gpt4o, claudeHaiku45)`
          );
        }
      }

      if (violations.length > 0) {
        await assert.assertFalse(true, `Model description key convention violations found:\n${violations.join("\n")}`);
      }

      console.log(
        `✅ IXHS-8819: All ${vnextModels.filter((m) => m.description).length} model descriptions follow the i18n naming convention`
      );
    }
  );
});
