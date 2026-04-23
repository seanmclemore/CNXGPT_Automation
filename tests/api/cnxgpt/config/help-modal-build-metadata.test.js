/**
 * @module Help Modal - Build Metadata API
 *
 * Verifies /api/config exposes gitSha + buildDate for the Help modal rows
 * added in IXHS-9021.
 *
 * Automation Story: IXHS-9022
 *
 * Test Cases Covered:
 *  - IXHS-9023: /api/config returns buildDate + gitSha with the expected shape
 *
 * Notes on Xray discrepancies (IXHS-9023 should be amended):
 *  - Xray step says "/api/version" — the actual endpoint is /api/config.
 *  - Xray step also asserts a "version" field — there is no version field on
 *    /api/config. The Help modal's version row is sourced from Vite's
 *    __APP_VERSION__ compile-time global (from package.json), not this API.
 */
import { test, expect } from "../../../../fixtures/api.fixture";

const FULL_SHA = /^[0-9a-f]{40}$/;
// Build date is an ISO 8601 UTC timestamp (with or without milliseconds).
// Permissive regex — full validity is also checked via Date.parse.
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

test.describe(
  "Help Modal - Build Metadata API",
  { tag: ["@api", "@cnxchatRegression", "@feature=help-modal-build-metadata"] },
  () => {
    test(
      "IXHS-9023: /api/config returns buildDate + gitSha with the expected shape",
      { tag: ["@IXHS-9022", "@IXHS-9021"] },
      async ({ configClient, assert }) => {
        const response = await configClient.getConfig();

        await assert.assertEquals(200, response.status, "Expected /api/config to return 200");

        const { data } = response;
        console.log(`/api/config — gitSha=${data?.gitSha}, buildDate=${data?.buildDate}`);

        // Schema: gitSha + buildDate keys must be present
        configClient.validateConfigSchema(data);

        // gitSha: populated on pipeline-built images. Empty string is the em-dash fallback
        // case (e.g. local dev without --build-arg). Either is acceptable, but when set it
        // must be a 40-char hex commit hash.
        if (data.gitSha && data.gitSha.length > 0) {
          expect(data.gitSha).toMatch(FULL_SHA);
          console.log(`IXHS-9023: gitSha is a valid 40-char hex SHA`);
        } else {
          console.log(
            `ℹ️ IXHS-9023: gitSha is empty — environment built without --build-arg GIT_SHA (em-dash fallback case)`
          );
        }

        // buildDate: populated on pipeline-built images. Empty string is the fallback case.
        if (data.buildDate && data.buildDate.length > 0) {
          expect(data.buildDate).toMatch(ISO_UTC);
          const parsed = Date.parse(data.buildDate);
          await assert.assertFalse(
            Number.isNaN(parsed),
            `buildDate must be a parseable ISO 8601 UTC timestamp — got "${data.buildDate}"`
          );
          console.log(`IXHS-9023: buildDate "${data.buildDate}" is a valid ISO 8601 UTC timestamp`);
        } else {
          console.log(
            `ℹ️ IXHS-9023: buildDate is empty — environment built without --build-arg BUILD_DATE (em-dash fallback case)`
          );
        }

        console.log("✅ IXHS-9023: /api/config exposes gitSha + buildDate as expected");
      }
    );
  }
);
