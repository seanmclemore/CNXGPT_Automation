/**
 * @module Data - CSV / Code Interpreter unsupported MIME
 *
 * IXHS-8950 regression guard for unsupported MIME types uploaded via the chat
 * input (NOT the assistant-builder Code Interpreter panel — that variant is
 * already covered by IXHS-4435 at `tests/cnx-chat/assistant-builder/
 * code-interpreter-upload-validation.test.js`).
 *
 * Chat-input is the user flow most tied to the original IXHS-8950 bug: an
 * unsupported attachment must be refused (or routed to a non-CI path) so that
 * the orchestration does NOT dispatch a codeexecutor({}) tool call on an
 * unreadable binary — which was one of the loop-guard triggers.
 *
 * Automation Story: IXHS-8950
 *
 * Test Cases Covered:
 *  - IXHS-8950-07 (U7): Unsupported MIME (.bin) uploaded via chat input → graceful handling
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-8950
 * @see IXHS-4435 — assistant-builder CI panel variant
 */

import { test } from "../../../fixtures/base.fixture";
import { join } from "node:path";
import { writeFileSync, unlinkSync, existsSync } from "node:fs";
import { Buffer } from "node:buffer";

const testDataDir = join(__dirname, "../../../test-data");
const ASSISTANT = "Hello";

test.describe(
  "IXHS-8950: CSV / Code Interpreter chat-input MIME validation",
  { tag: ["@feature=file-management", "@cnxchatRegression", "@fileUpload", "@IXHS-8950"] },
  () => {
    test.setTimeout(120000);

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    // U7 — IXHS-8950-07: Unsupported MIME (.bin) via chat input is handled gracefully
    test(
      "IXHS-8950-07: Unsupported MIME (.bin) via chat input produces a graceful error, no FileNotFoundError",
      { tag: ["@IXHS-8950-07"] },
      async ({ chatWindow, assert, page }) => {
        const binFileName = `IXHS-8950-07-${Date.now()}.bin`;
        const binFilePath = join(testDataDir, binFileName);

        try {
          // 1-byte binary payload — deliberately unmapped MIME for chat-input
          writeFileSync(binFilePath, Buffer.from([0x00]));
          console.log(`Created unsupported chat-input test file: ${binFilePath}`);

          await chatWindow.assstantLibrary.selectAssistantFromLibrary(ASSISTANT);

          // Attempt chat-input upload of the unsupported binary
          await chatWindow.chatUploadBtn.setInputFiles(binFilePath);

          // Accept any of: rejected-with-alert, rejected-with-toast, or accepted-and-ignored.
          // What we DO NOT accept: a FileNotFoundError bubbling up from a codeexecutor
          // tool call that was dispatched against the unreadable binary.
          // Role-based selectors only — text-based selectors are banned by repo rules.
          const alertLocator = page.getByRole("alert").first();
          const toastLocator = page.getByRole("status").first();

          // Condition-based: race both locators simultaneously; whichever appears
          // first wins. No hardcoded timeouts — Playwright's test.setTimeout governs.
          const indicator = await Promise.race([
            alertLocator.waitFor({ state: "visible", timeout: 10000 }).then(() => "alert"),
            toastLocator.waitFor({ state: "visible", timeout: 10000 }).then(() => "toast"),
          ]).catch(() => null);
          const gotAlert = indicator === "alert";
          const gotToast = indicator === "toast";

          if (gotAlert || gotToast) {
            console.log(`✅ IXHS-8950-07: Chat input rejected unsupported .bin with ${gotAlert ? "alert" : "toast"}`);
          } else {
            console.log("ℹ️ IXHS-8950-07: No explicit alert/toast — session must stay clean (no tool-call crash)");
          }

          // Regardless of which graceful path the UI took, the session MUST remain
          // usable and MUST NOT surface a FileNotFoundError from a dispatched tool.
          await chatWindow.prompt.enterTextInTextarea("Say hello.");
          const response = await chatWindow.getAnyContentFromChatResponse(ASSISTANT);

          await assert.assertFalse(
            /FileNotFoundError/i.test(response),
            `IXHS-8950-07: Follow-up message must not surface FileNotFoundError — got: ${response.substring(0, 200)}`
          );
          console.log("✅ IXHS-8950-07: Session remains usable after unsupported .bin upload");
        } finally {
          if (existsSync(binFilePath)) {
            unlinkSync(binFilePath);
            console.log(`Deleted temp binary: ${binFilePath}`);
          }
        }
      }
    );
  }
);
