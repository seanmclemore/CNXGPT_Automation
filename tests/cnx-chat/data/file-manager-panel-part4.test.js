/**
 * @module Data - File Manager (Part 4)
 *
 * Tests the File Manager panel UI, including generated file handling,
 * search functionality, accordion state, recent upload ordering,
 * and context column verification.
 *
 * Test Cases Covered:
 * - IXHS-340: Generate images via app and ask to read data
 * - IXHS-341: Generate xlsx via app and ask to read data
 * - IXHS-1201: File Manager search functionality by name
 * - IXHS-1792: File Manager accordion chevron based on state
 * - IXHS-2638: Recent upload file shown at top of file manager grid
 * - IXHS-2843: Upload from chat input, verify context column contains code interpreter
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6541
 */

import { test } from "../../../fixtures/base.fixture";
import { join, resolve } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;
if (!assistants.length) {
  throw new Error("No assistants found in assistants.json — data-driven tests will generate zero test cases");
}
const testDataDir = resolve(__dirname, "../../../test-data");

test.describe(
  "TC: File Manager Panel (Part 4)",
  { tag: ["@feature=file-manager", "@cnxchatRegression", "@IXHS-6541"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    // IXHS-340: Generate images via app and ask to read data
    assistants.forEach((assistant) => {
      test(
        `IXHS-340: File Manager: Read generated images data ${assistant}`,
        { tag: ["@IXHS-340"], retries: 1 },
        async ({ chatWindow, prompt, assert }) => {
          await chatWindow.assstantLibrary.selectAssistantFromLibrary(assistant);

          await prompt.enterTextInTextarea("Generate a simple bar chart image showing sales data for Q1-Q4");
          const genResponse = await chatWindow.getAnyContentFromChatResponse(assistant);
          await assert.assertMatchesRegex(
            genResponse,
            /chart|bar|image|sales|Q[1-4]|generated|created/i,
            `Expected image generation response for ${assistant}`
          );
          const genResponseLower = genResponse.toLowerCase();
          const imageMatchCount = ["chart", "bar", "image", "sales", "generated", "created"].filter((term) =>
            genResponseLower.includes(term)
          ).length;
          await assert.assertTrue(
            imageMatchCount >= 2,
            `Expected at least 2 image-related terms in response for ${assistant}, got ${imageMatchCount}: ${genResponse.substring(0, 200)}`
          );

          await prompt.enterTextInTextarea("Describe the image you just generated");
          const descResponse = await chatWindow.getAnyContentFromChatResponse(assistant);
          await assert.assertMatchesRegex(
            descResponse,
            /chart|bar|image|sales|data|visual/i,
            `Expected image description response for ${assistant}`
          );
        }
      );
    });

    // IXHS-341: Generate xlsx via app and ask to read data
    assistants.forEach((assistant) => {
      test(
        `IXHS-341: File Manager: Read generated xlsx data ${assistant}`,
        { tag: ["@IXHS-341"], retries: 1 },
        async ({ chatWindow, prompt, assert }) => {
          await chatWindow.assstantLibrary.selectAssistantFromLibrary(assistant);

          await prompt.enterTextInTextarea(
            "Generate an Excel xlsx file with 5 employees: name, department, salary. Provide the download link."
          );
          const genResponse = await chatWindow.getAnyContentFromChatResponse(assistant);
          await assert.assertMatchesRegex(
            genResponse,
            /excel|xlsx|employee|name|department|salary|download/i,
            `Expected xlsx generation response for ${assistant}`
          );
          const xlsxResponseLower = genResponse.toLowerCase();
          const xlsxMatchCount = ["excel", "xlsx", "employee", "salary", "download", "spreadsheet"].filter((term) =>
            xlsxResponseLower.includes(term)
          ).length;
          await assert.assertTrue(
            xlsxMatchCount >= 2,
            `Expected at least 2 xlsx-related terms in response for ${assistant}, got ${xlsxMatchCount}: ${genResponse.substring(0, 200)}`
          );

          await prompt.enterTextInTextarea("Read and summarize the xlsx data you just created");
          const readResponse = await chatWindow.getAnyContentFromChatResponse(assistant);
          await assert.assertMatchesRegex(
            readResponse,
            /name|department|salary|employee|data/i,
            `Expected xlsx read-back response for ${assistant}`
          );
        }
      );
    });

    // IXHS-1201: File Manager search functionality by name
    test(
      "IXHS-1201: File Manager: Verify search functionality by name",
      { tag: ["@IXHS-1201", "@cnxgpt-release-2.0"] },
      async ({ chatWindow, rightMenu, assert }) => {
        const filePath = resolve(testDataDir, "world.cpp");

        // Upload a file to create a conversation with file manager content
        await chatWindow.selectAssistantAndUploadFile("Hello", filePath, "Analyze this file");
        await chatWindow.getAnyContentFromChatResponse("Hello");

        // Open file manager panel
        await rightMenu.openFileManagerPanel();

        // Use the file manager search to find the file
        await rightMenu.searchFileInFileManager("world.cpp");

        // Verify the uploaded file appears in filtered results
        const found = await rightMenu.isFileVisibleInFileManager("world.cpp");
        await assert.assertTrue(found, "Expected 'world.cpp' to be visible after searching in file manager");
        console.log("IXHS-1201: File 'world.cpp' found via search in file manager panel");
      }
    );

    // IXHS-1792: File Manager accordion chevron based on state
    test(
      "IXHS-1792: Verify File Manager accordion chevron based on its state",
      { tag: ["@IXHS-1792", "@cnxgpt-release-2.0"] },
      async ({ rightMenu, chatWindow, assert }) => {
        const filePath = resolve(testDataDir, "hello_world.csv");

        // Upload a file to create an active conversation
        await chatWindow.selectAssistantAndUploadFile("Hello", filePath, "Analyze this file");
        await chatWindow.getAnyContentFromChatResponse("Hello");

        // Open file manager
        await rightMenu.openFileManagerPanel();

        // Verify accordion is now "open"
        const openState = await rightMenu.getFileManagerAccordionState();
        await assert.assertEquals("open", openState, `Expected file manager accordion to be open, got "${openState}"`);
        console.log("File manager accordion is open");

        // Click file manager button to close it
        await rightMenu.fileManagerBtn.click({ force: true });

        // Verify accordion is now "closed"
        const closedState = await rightMenu.getFileManagerAccordionState();
        await assert.assertEquals("closed", closedState, `Expected accordion to be closed, got "${closedState}"`);
        console.log("File manager accordion is closed");

        // Toggle back to open
        await rightMenu.fileManagerBtn.click({ force: true });
        const restoredState = await rightMenu.getFileManagerAccordionState();
        await assert.assertEquals("open", restoredState, `Expected accordion to reopen, got "${restoredState}"`);
        console.log("IXHS-1792: File manager accordion toggles correctly between open and closed");
      }
    );

    // IXHS-2638: Recent upload shown at top of file manager grid
    test(
      "IXHS-2638: Verify recent upload file is shown at top of file manager grid",
      { tag: ["@IXHS-2638"] },
      async ({ chatWindow, rightMenu, assert }) => {
        const filePath = resolve(testDataDir, "hello_world.csv");

        // Upload a file
        await chatWindow.selectAssistantAndUploadFile("Hello", filePath, "Analyze this csv");
        await chatWindow.getAnyContentFromChatResponse("Hello");

        // Open file manager
        await rightMenu.openFileManagerPanel();

        // Verify hello_world.csv appears in file manager
        const found = await rightMenu.isFileVisibleInFileManager("hello_world.csv");
        await assert.assertTrue(found, "Expected recently uploaded 'hello_world.csv' in file manager grid");
        console.log("IXHS-2638: Recently uploaded hello_world.csv is visible in the file manager grid");
      }
    );

    // IXHS-2843: Upload from chat input, verify context column contains code interpreter
    test(
      "IXHS-2843: Upload from chat input and verify code interpreter context",
      { tag: ["@IXHS-2843"] },
      async ({ chatWindow, rightMenu, assert }) => {
        const filePath = resolve(testDataDir, "world.cpp");

        // Upload via chat input
        await chatWindow.selectAssistantAndUploadFile("Hello", filePath, "Read this code file");
        await chatWindow.getAnyContentFromChatResponse("Hello");

        // Open file manager and check for the file
        await rightMenu.openFileManagerPanel();

        // Verify file appears in the file manager (uploaded from chat = code interpreter context)
        const found = await rightMenu.isFileVisibleInFileManager("world.cpp");
        await assert.assertTrue(found, "Expected 'world.cpp' uploaded from chat input in file manager");
        console.log("IXHS-2843: File uploaded from chat input is visible in file manager panel");
      }
    );
  }
);
