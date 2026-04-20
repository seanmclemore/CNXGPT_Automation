/**
 * @module AdminCenter — Teams — Balance Token Monthly Reset
 *
 * This test case is currently NOT automatable end-to-end.
 *
 * The precondition in the Xray test steps requires waiting until the 1st day of
 * the following month for the scheduled backend job to reset each user's
 * TokenBalance to the configured default (1,000,000). There is no UI or API
 * trigger exposed from the admin app to invoke that reset on demand, so the
 * assertion "balance is 1,000,000 at login on day 1" cannot be produced from a
 * single E2E run.
 *
 * Options considered:
 *  1. Time-mocking — not possible; the scheduled job runs in the backend, not in
 *     the browser or test process.
 *  2. Direct MongoDB write to bump TokenBalance — bypasses the feature under
 *     test (we would only be verifying our own seed, not the reset job).
 *  3. Hitting a reset endpoint — none exists in AdminApp services today.
 *
 * Leaving the test skipped with this explanation keeps IXHS-2938 traceable in
 * the suite without giving a false sense of coverage. Revisit if/when a trigger
 * endpoint or time-travel harness is added.
 *
 * Automation Story: IXHS-6708
 *
 * Test Cases Covered:
 *  - IXHS-2938: Balance token reset on 1st of every month (SKIPPED)
 */

import { test } from "../../../fixtures/admin-center.fixture";

test.describe(
  "AdminCenter — Balance Token Monthly Reset",
  { tag: ["@adminCenterRegression", "@feature=adminCenter-token-request-ai"] },
  () => {
    test.skip("IXHS-2938: Balance token reset on 1st of every month", { tag: ["@IXHS-6708"] }, async () => {
      // Intentionally unimplemented. See module header for the rationale and
      // the conditions under which this can be reopened for automation.
    });
  }
);
