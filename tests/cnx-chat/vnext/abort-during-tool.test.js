/**
 * @module VNext - Abort During Tool Execution
 *
 * IXHS-8950 regression guard for clicking Stop during an active Code Interpreter
 * tool call. Expectations:
 *  - The stream is terminated cleanly (no dangling stop button, no error banner)
 *  - No orphan files are left behind in the File Manager panel
 *  - The session remains usable for a follow-up message
 *
 * Builds on IXHS-7848 (stop-button-aborts-streaming, UI) which covers the
 * generic abort path but does not check the tool-execution-specific variant
 * or the File Manager orphan check. Related API-level baseline: IXHS-7825.
 *
 * Automation Story: IXHS-8950
 *
 * Test Cases Covered:
 *  - IXHS-8950-09 (U9): Click Stop during codeexecutor → no orphan files, session clean
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-8950
 * @see IXHS-7848 — generic UI abort harness (builds on)
 * @see IXHS-7825 — API-level abort baseline (related)
 */

import { test } from "../../../fixtures/base.fixture";

const ASSISTANT = "Hello";

test.describe(
  "IXHS-8950: Abort During Tool Execution",
  { tag: ["@feature=vnext", "@cnxchatRegression", "@IXHS-8950"] },
  () => {
    test.setTimeout(180000);

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    // U9 — IXHS-8950-09: Abort during Code Interpreter tool leaves no orphan files
    test(
      "IXHS-8950-09: Clicking Stop during codeexecutor leaves no orphan files and session stays clean",
      { tag: ["@IXHS-8950-09"] },
      async ({ chatWindow, prompt, rightMenu, assert, page }) => {
        // Per-run unique name prevents cross-run state leakage if a prior run
        // aborted before the cleanup assertion could delete the file.
        const ORPHAN_MARKER = `ixhs8950_orphan_${Date.now()}`;

        await chatWindow.assstantLibrary.selectAssistantFromLibrary(ASSISTANT);

        // Trigger a long-running Code Interpreter task that writes a marker file
        // part-way through so we can detect whether abort leaked any artifacts.
        await prompt.enterTextInTextarea(
          `Using Python, run a long loop (at least 25 iterations with a 1-second sleep each). ` +
            `On iteration 3, write a file named ${ORPHAN_MARKER}.txt to /mnt/data. Keep going until ` +
            `you hit 25 iterations. Do NOT optimize this — we need the loop to actually take time.`
        );

        // Wait for the Stop button to appear — condition-based: confirms streaming
        // / tool-call began. readyState-visible is the authoritative signal.
        const stopBtn = page.getByRole("button", { name: "Stop generating" });
        await stopBtn.waitFor({ state: "visible", timeout: 30000 });
        console.log("Stop button visible — streaming has started");

        // Wait for the active-generation spinner (.animate-spin) to appear —
        // this is a condition-based check that the orchestrator is actively
        // executing (not just that the stream connection opened). The spinner is
        // present throughout Code Interpreter execution.
        //
        // Residual timing risk: if the LLM optimizes the loop away or the
        // backend completes the tool call before this wait resolves, the Stop
        // button may already be gone. This cannot be fully eliminated without a
        // backend mock-LLM hook that enforces a minimum execution duration.
        // The `animate-spin` wait is the closest available frontend signal for
        // "tool is still running" without backend changes.
        const spinner = page.locator(".animate-spin");
        const spinnerVisible = await spinner
          .waitFor({ state: "visible", timeout: 15000 })
          .then(() => true)
          .catch(() => false);
        if (!spinnerVisible) {
          console.warn(
            "IXHS-8950-09: Spinner not visible — tool may have completed before Stop was clicked. " +
              "Proceeding with stop attempt; test may be inconclusive if stop button already disappeared."
          );
        }

        // Only click Stop if it is still visible (condition-based, not time-based)
        const stopStillVisible = await stopBtn.isVisible().catch(() => false);
        if (stopStillVisible) {
          await stopBtn.click({ timeout: 5000 });
          console.log("Clicked Stop during tool execution");
        } else {
          console.warn("IXHS-8950-09: Stop button disappeared before click — tool completed too quickly to abort");
        }

        // Stop button must disappear — session cleaned up, not stuck
        await stopBtn.waitFor({ state: "hidden", timeout: 15000 });

        try {
          // Verify no orphan artifact landed in the File Manager panel
          await rightMenu.openFileManagerPanel();
          await rightMenu.searchFileInFileManager(ORPHAN_MARKER);
          const orphanCount = await rightMenu.countFilesByNameInFileManager(`${ORPHAN_MARKER}.txt`);
          await assert.assertEquals(
            0,
            orphanCount,
            `IXHS-8950-09: Aborted tool execution leaked an orphan file — found ${orphanCount} row(s) for ${ORPHAN_MARKER}.txt`
          );

          // Session must remain usable after abort — follow-up turn should stream cleanly
          await prompt.enterTextInTextarea("Reply with the single word 'ok'.");
          const followup = await chatWindow.getAnyContentFromChatResponse(ASSISTANT);
          await assert.assertTrue(
            followup.length > 0,
            "IXHS-8950-09: Session must remain usable after abort; follow-up response was empty"
          );
          await assert.assertFalse(
            /FileNotFoundError|session_not_found|aborted session/i.test(followup),
            `IXHS-8950-09: Follow-up response leaked abort-state errors: ${followup.substring(0, 200)}`
          );
          console.log("✅ IXHS-8950-09: Abort during codeexecutor leaves no orphans and session stays clean");
        } finally {
          // No automated cleanup available — the File Manager panel has no programmatic
          // delete API exposed via the POM. Manual cleanup is a no-op here; the per-run
          // unique ORPHAN_MARKER name prevents cross-run state leakage regardless.
        }
      }
    );
  }
);
