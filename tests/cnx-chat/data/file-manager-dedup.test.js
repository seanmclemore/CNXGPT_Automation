/**
 * @module Data - File Manager Deduplication
 *
 * IXHS-8950 regression tests for File Manager row deduplication behavior when
 * Code Interpreter generates or receives files across multiple turns and
 * contexts. The underlying bug: repeat generation of the same (filename,
 * context) pair was producing duplicate File Manager rows and, at the API layer,
 * tool-call loops that hit the orchestration loop guard.
 *
 * Dedup key is (filename, context):
 *  - Same filename, same context → coalesce to 1 row (U1, U2)
 *  - Different filenames, same context → 2 rows (U3, U8)
 *  - Same filename, different contexts → 2 rows (U4)
 *
 * Automation Story: IXHS-8950
 *
 * Test Cases Covered:
 *  - IXHS-8950-01 (U1): Regenerate chart.png across 2 turns → 1 File Manager row
 *  - IXHS-8950-02 (U2): savefig + plt.show() dedups to a single row
 *  - IXHS-8950-03 (U3): Two differently-named charts in one turn → 2 rows
 *  - IXHS-8950-04 (U4): Same filename under chat + assistants_output → 2 rows
 *  - IXHS-8950-08 (U8): Chart a.png turn 1, b.png turn 2 → 2 distinct rows
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-8950
 * @see IXHS-6212 — chart generation + Created Date baseline (builds on)
 * @see IXHS-340 / IXHS-341 — multi-file-type generation foundation
 * @see IXHS-2843 — chat-upload + code-interpreter context column
 */

import { test } from "../../../fixtures/base.fixture";

const ASSISTANT = "Hello";

test.describe(
  "IXHS-8950: File Manager Dedup",
  { tag: ["@feature=file-manager", "@cnxchatRegression", "@fileUpload", "@IXHS-8950"] },
  () => {
    test.setTimeout(180000);

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    // U1 — IXHS-8950-01: Regenerate chart.png across 2 turns → 1 File Manager row
    test(
      "IXHS-8950-01: Regenerating chart.png across 2 turns dedups to a single File Manager row",
      { tag: ["@IXHS-8950-01", "@productionSmoke"] },
      async ({ chatWindow, prompt, rightMenu, assert, leftSideMenu }) => {
        // Start a fresh conversation to prevent File Manager rows from prior tests
        // polluting the count assertions in this test.
        await leftSideMenu.startNewConversation();
        await chatWindow.assstantLibrary.selectAssistantFromLibrary(ASSISTANT);

        // Turn 1: generate chart.png
        await prompt.enterTextInTextarea(
          "Generate a bar chart of Q1=100 Q2=200 Q3=150 Q4=300 and save it as chart.png"
        );
        await chatWindow.getAnyContentFromChatResponse(ASSISTANT);

        // Turn 2: regenerate the SAME filename
        await prompt.enterTextInTextarea(
          "Regenerate that same chart with updated Q4=400 and save it again as chart.png"
        );
        await chatWindow.getAnyContentFromChatResponse(ASSISTANT);

        await rightMenu.openFileManagerPanel();
        await rightMenu.searchFileInFileManager("chart.png");

        const rowCount = await rightMenu.countFilesByNameInFileManager("chart.png");
        await assert.assertEquals(
          1,
          rowCount,
          `IXHS-8950-01: Expected exactly 1 File Manager row for chart.png after regeneration, got ${rowCount}`
        );
        console.log("✅ IXHS-8950-01: chart.png regenerated across 2 turns coalesces to a single row");
      }
    );

    // U2 — IXHS-8950-02: savefig + plt.show() in one turn dedups to 1 row
    test(
      "IXHS-8950-02: savefig + plt.show() in a single turn produces a single File Manager row",
      { tag: ["@IXHS-8950-02"] },
      async ({ chatWindow, prompt, rightMenu, assert, leftSideMenu }) => {
        await leftSideMenu.startNewConversation();
        await chatWindow.assstantLibrary.selectAssistantFromLibrary(ASSISTANT);

        await prompt.enterTextInTextarea(
          "Generate a bar chart of Q1=10 Q2=20 Q3=15 Q4=30. In one turn, call both " +
            "plt.savefig('sales.png') and plt.show() so we can verify the File Manager handles both outputs."
        );
        await chatWindow.getAnyContentFromChatResponse(ASSISTANT);

        await rightMenu.openFileManagerPanel();
        await rightMenu.searchFileInFileManager("sales.png");

        const rowCount = await rightMenu.countFilesByNameInFileManager("sales.png");
        await assert.assertEquals(
          1,
          rowCount,
          `IXHS-8950-02: Expected 1 row for sales.png after savefig+show combined, got ${rowCount}`
        );
        console.log("✅ IXHS-8950-02: savefig + plt.show() in one turn dedups to a single row");
      }
    );

    // U3 — IXHS-8950-03: Two differently-named charts in one turn → 2 rows
    test(
      "IXHS-8950-03: Two differently-named charts in a single turn produce 2 distinct File Manager rows",
      { tag: ["@IXHS-8950-03"] },
      async ({ chatWindow, prompt, rightMenu, assert, leftSideMenu }) => {
        // Start a fresh conversation to prevent File Manager rows from prior tests
        // polluting the count assertions in this test.
        await leftSideMenu.startNewConversation();
        await chatWindow.assstantLibrary.selectAssistantFromLibrary(ASSISTANT);

        await prompt.enterTextInTextarea(
          "In one turn, generate two charts. Save the first with plt.savefig('chart1.png') and the " +
            "second with plt.savefig('chart2.png'). Return both download links."
        );
        await chatWindow.getAnyContentFromChatResponse(ASSISTANT);

        await rightMenu.openFileManagerPanel();

        await rightMenu.searchFileInFileManager("chart1.png");
        const chart1Count = await rightMenu.countFilesByNameInFileManager("chart1.png");
        await assert.assertEquals(1, chart1Count, `IXHS-8950-03: Expected 1 row for chart1.png, got ${chart1Count}`);

        await rightMenu.searchFileInFileManager("chart2.png");
        const chart2Count = await rightMenu.countFilesByNameInFileManager("chart2.png");
        await assert.assertEquals(1, chart2Count, `IXHS-8950-03: Expected 1 row for chart2.png, got ${chart2Count}`);
        console.log("✅ IXHS-8950-03: Two differently-named charts produce 2 distinct rows");
      }
    );

    // U4 — IXHS-8950-04: Same filename under chat + assistants_output contexts → 2 rows
    test(
      "IXHS-8950-04: Same filename under chat + assistants_output contexts preserves 2 rows",
      { tag: ["@IXHS-8950-04"] },
      async ({ chatWindow, prompt, rightMenu, assert, leftSideMenu }) => {
        await leftSideMenu.startNewConversation();
        await chatWindow.assstantLibrary.selectAssistantFromLibrary(ASSISTANT);

        // First generation — the assistant writes report.png via Code Interpreter
        // (context=assistants_output for generated artifacts).
        await prompt.enterTextInTextarea(
          "Using Python, generate a simple bar chart and save it as report.png. This is the " +
            "assistants_output context."
        );
        await chatWindow.getAnyContentFromChatResponse(ASSISTANT);

        // Second turn — trigger an upload from the chat-input context with the same
        // filename so the File Manager has two distinct (filename, context) rows.
        await prompt.enterTextInTextarea(
          "Now generate a *different* chart with different data and also save it as report.png, " +
            "but treat it as a chat-input artifact so it is tagged under the chat context."
        );
        await chatWindow.getAnyContentFromChatResponse(ASSISTANT);

        await rightMenu.openFileManagerPanel();
        await rightMenu.searchFileInFileManager("report.png");

        const rowCount = await rightMenu.countFilesByNameInFileManager("report.png");
        await assert.assertTrue(
          rowCount >= 2,
          `IXHS-8950-04: Expected ≥2 File Manager rows for report.png across 2 distinct contexts, got ${rowCount}`
        );
        console.log(`✅ IXHS-8950-04: report.png preserved across ${rowCount} distinct contexts`);
      }
    );

    // U8 — IXHS-8950-08: a.png turn 1; b.png turn 2 → 2 distinct File Manager rows
    test(
      "IXHS-8950-08: a.png (turn 1) + b.png (turn 2) produce 2 distinct File Manager rows",
      { tag: ["@IXHS-8950-08"] },
      async ({ chatWindow, prompt, rightMenu, assert, leftSideMenu }) => {
        // Start a fresh conversation to prevent File Manager rows from prior tests
        // polluting the count assertions in this test.
        await leftSideMenu.startNewConversation();
        await chatWindow.assstantLibrary.selectAssistantFromLibrary(ASSISTANT);

        // Turn 1: generate a.png
        await prompt.enterTextInTextarea("Generate a simple line chart and save it as a.png");
        await chatWindow.getAnyContentFromChatResponse(ASSISTANT);

        // Turn 2: generate b.png
        await prompt.enterTextInTextarea("Now generate a different bar chart and save it as b.png");
        await chatWindow.getAnyContentFromChatResponse(ASSISTANT);

        await rightMenu.openFileManagerPanel();

        await rightMenu.searchFileInFileManager("a.png");
        const aCount = await rightMenu.countFilesByNameInFileManager("a.png");
        await assert.assertEquals(1, aCount, `IXHS-8950-08: Expected 1 row for a.png, got ${aCount}`);

        await rightMenu.searchFileInFileManager("b.png");
        const bCount = await rightMenu.countFilesByNameInFileManager("b.png");
        await assert.assertEquals(1, bCount, `IXHS-8950-08: Expected 1 row for b.png, got ${bCount}`);
        console.log("✅ IXHS-8950-08: Two differently-named charts across 2 turns produce 2 distinct rows");
      }
    );
  }
);
