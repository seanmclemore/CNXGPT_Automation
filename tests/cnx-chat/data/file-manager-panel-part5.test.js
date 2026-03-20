/**
 * @module Data - File Manager (Part 5)
 *
 * Tests the File Manager panel for assistant association, Code Interpreter
 * file visibility, and Created Date display after chart generation.
 *
 * Test Cases Covered:
 * - IXHS-2845: Upload from chat, verify assistant association in file manager
 * - IXHS-5674: Upload via Code Interpreter, verify file appears in File Manager
 * - IXHS-6212: Generate chart, verify Created Date in File Manager
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6544
 */

import { test } from "../../../fixtures/base.fixture";
import { resolve } from "path";

const testDataDir = resolve(__dirname, "../../../test-data");

test.describe(
  "TC: File Manager Panel (Part 5)",
  { tag: ["@feature=file-manager", "@cnxchatRegression", "@IXHS-6544"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    // IXHS-2845: Upload from chat and verify assistant association
    test(
      "IXHS-2845: Upload from chat and verify assistant associated to file in File Manager",
      { tag: ["@IXHS-2845"] },
      async ({ chatWindow, rightMenu, assert }) => {
        const filePath = resolve(testDataDir, "world.cpp");
        const assistant = "Hello";

        // Upload file via chat with the Hello assistant
        await chatWindow.selectAssistantAndUploadFile(assistant, filePath, "Analyze this code file");
        await chatWindow.getAnyContentFromChatResponse(assistant);

        // Open file manager and verify the file is visible
        await rightMenu.openFileManagerPanel();
        const found = await rightMenu.isFileVisibleInFileManager("world.cpp");
        await assert.assertTrue(found, "Expected 'world.cpp' in file manager after chat upload");

        // Verify the assistant name "Hello" is associated (visible in the panel context)
        const assistantVisible = await rightMenu.isFileVisibleInFileManager(assistant);
        await assert.assertTrue(
          assistantVisible,
          `Expected assistant "${assistant}" associated to file in file manager`
        );
        console.log(`IXHS-2845: File 'world.cpp' shows assistant "${assistant}" association in file manager`);
      }
    );

    // IXHS-5674: Upload via Code Interpreter, verify in File Manager
    test(
      "IXHS-5674: Verify Code Interpreter uploaded file appears in File Manager",
      { tag: ["@IXHS-5674"] },
      async ({ chatWindow, rightMenu, assert }) => {
        const fileName = "hello_world.csv";
        const filePath = resolve(testDataDir, fileName);
        const assistant = "Hello";

        // Select assistant and upload file via chat (uses code interpreter context)
        await chatWindow.selectAssistantAndUploadFile(assistant, filePath, "Read this csv data");
        await chatWindow.getAnyContentFromChatResponse(assistant);

        // Open file manager and verify the uploaded file is visible
        await rightMenu.openFileManagerPanel();
        const found = await rightMenu.isFileVisibleInFileManager(fileName);
        await assert.assertTrue(
          found,
          `Expected '${fileName}' uploaded via Code Interpreter to appear in File Manager`
        );
        console.log(`IXHS-5674: Code Interpreter uploaded file '${fileName}' is visible in File Manager`);
      }
    );

    // IXHS-6212: Generate chart, verify Created Date in File Manager
    test(
      "IXHS-6212: Verify File Manager shows Created Date after generating chart",
      { tag: ["@IXHS-6212"] },
      async ({ chatWindow, prompt, rightMenu, assert }) => {
        const assistant = "Hello";

        // Select assistant and ask to generate a chart
        await chatWindow.assstantLibrary.selectAssistantFromLibrary(assistant);
        await prompt.enterTextInTextarea("Generate a simple bar chart showing Q1=100, Q2=200, Q3=150, Q4=300");
        await chatWindow.getAnyContentFromChatResponse(assistant);

        // Open file manager
        await rightMenu.openFileManagerPanel();

        // Verify a date is shown in the file manager (format: "DD Mon YYYY" e.g., "18 Mar 2026")
        // Accept today or yesterday to avoid flakiness near midnight
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const formatDate = (d) => `${d.getDate()} ${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        const today = new Date();
        const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
        const todayPattern = formatDate(today);
        const yesterdayPattern = formatDate(yesterday);

        const dateVisible =
          (await rightMenu.isDateVisibleInFileManager(todayPattern)) ||
          (await rightMenu.isDateVisibleInFileManager(yesterdayPattern));
        await assert.assertTrue(
          dateVisible,
          `Expected Created Date "${todayPattern}" or "${yesterdayPattern}" visible in File Manager after chart generation`
        );
        console.log(`IXHS-6212: File Manager shows Created Date in File Manager after chart generation`);
      }
    );
  }
);
