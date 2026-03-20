/**
 * @module Code Interpreter: Upload Validation
 *
 * IXHS-4076: Assistant builder: Code interpreter upload few files exceeding 512MB
 * IXHS-4433: Code interpreter upload a file and verify toast delayed message
 * IXHS-4435: Code interpreter upload a file and error handling
 * IXHS-4437: Code interpreter upload a file and verify file count
 */
import { test } from "../../../fixtures/base.fixture";
import { getRandomNumber } from "../../../utils/random-number-helper";
import { resolve, join } from "path";
import { writeFileSync, unlinkSync, existsSync, truncateSync } from "fs";

const testDataDir = resolve(__dirname, "../../../test-data");
let assistantName;

test.describe.serial(
  "Code Interpreter: Upload Validation",
  { tag: ["@feature=cnxchat-code-interpreter-file-upload", "@cnxchatRegression", "@IXHS-6521"] },
  () => {
    test.beforeEach(async ({ loginPage, header, assistantLibrary, rightMenu }) => {
      const randomNum = getRandomNumber(100000, 999999);
      assistantName = `automation-CIValidation${randomNum}`;

      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
      await rightMenu.createNewAssistant(assistantName, "CI validation test", "Test instructions", "CX", "Private");
      console.log(`Created assistant: ${assistantName}`);
    });

    test.afterEach(async ({ assistantLibrary }) => {
      try {
        await Promise.race([
          assistantLibrary.deleteAssistant(assistantName),
          new Promise((_, reject) => setTimeout(() => reject(new Error("Cleanup timeout")), 15000)),
        ]);
        console.log(`Cleaned up assistant: ${assistantName}`);
      } catch (e) {
        console.warn(`Cleanup skipped for ${assistantName}: ${e.message}`);
      }
    });

    test(
      "IXHS-4076: Verify code interpreter rejects files exceeding 512MB",
      { tag: ["@slow"] },
      async ({ rightMenu, assistantLibrary, assert }) => {
        // Increase timeout — generating large file takes time
        test.setTimeout(120000);

        // Generate a dummy file just over 512MB
        const largeFileName = `oversized-test-${Date.now()}.txt`;
        const largeFilePath = join(testDataDir, largeFileName);
        const sizeInBytes = 512 * 1024 * 1024 + 1024; // 512MB + 1KB

        try {
          console.log(`Generating ${sizeInBytes} byte sparse file: ${largeFilePath}`);
          writeFileSync(largeFilePath, "");
          truncateSync(largeFilePath, sizeInBytes);
          console.log("Large sparse file generated");

          // Open edit form and attempt upload
          await assistantLibrary.editAssistant(assistantName);
          await rightMenu.fileUploadCodeInterpreterBtn.setInputFiles([largeFilePath]);

          // Wait for error alert/toast about file size
          const alertMsg = rightMenu.alertMsg;
          await alertMsg.waitFor({ state: "visible", timeout: 15000 });
          const alertText = await alertMsg.innerText();
          console.log(`Alert message: "${alertText}"`);

          // Verify the error mentions size limit — require "512" AND a size-related word
          const alertLower = alertText.toLowerCase();
          const has512 = alertLower.includes("512");
          const hasSizeWord =
            alertLower.includes("size") || alertLower.includes("exceed") || alertLower.includes("limit");
          const hasSizeError = has512 && hasSizeWord;
          await assert.assertTrue(hasSizeError, `Expected size-related error, got: "${alertText}"`);
          console.log("IXHS-4076: File exceeding 512MB was rejected with appropriate error");
        } finally {
          // Always clean up the large file
          if (existsSync(largeFilePath)) {
            unlinkSync(largeFilePath);
            console.log(`Deleted dummy file: ${largeFilePath}`);
          }
        }
      }
    );

    test(
      "IXHS-4433: Verify toast message appears during code interpreter file upload",
      {},
      async ({ rightMenu, assistantLibrary, assert }) => {
        const fileName = "world.cpp";
        const filePath = join(testDataDir, fileName);

        // Open edit form and upload a file
        await assistantLibrary.editAssistant(assistantName);
        await rightMenu.fileUploadCodeInterpreterBtn.setInputFiles([filePath]);

        // Verify toast/popup message appears with upload status
        await rightMenu.uploadToastMsg.waitFor({ state: "visible", timeout: 30000 });
        const toastText = await rightMenu.uploadToastMsg.innerText();
        console.log(`Upload toast message: "${toastText}"`);

        // Verify the toast contains a relevant upload message
        const hasUploadMsg = toastText.toLowerCase().includes("upload") || toastText.toLowerCase().includes("process");
        await assert.assertTrue(hasUploadMsg, `Expected upload-related toast, got: "${toastText}"`);

        // Wait for the toast to disappear (upload completes)
        await rightMenu.uploadToastMsg.waitFor({ state: "hidden", timeout: 60000 });
        console.log("IXHS-4433: Toast delayed message appeared and disappeared after upload completed");
      }
    );

    test(
      "IXHS-4435: Verify error handling for unsupported file upload in code interpreter",
      {},
      async ({ rightMenu, assistantLibrary, assert }) => {
        // Create a temp file with unsupported extension
        const invalidFileName = `invalid-test-${Date.now()}.exe`;
        const invalidFilePath = join(testDataDir, invalidFileName);

        try {
          writeFileSync(invalidFilePath, "dummy content for unsupported file type test");
          console.log(`Created invalid test file: ${invalidFilePath}`);

          // Open edit form and attempt upload
          await assistantLibrary.editAssistant(assistantName);
          await rightMenu.fileUploadCodeInterpreterBtn.setInputFiles([invalidFilePath]);

          // Wait for error alert about unsupported file type
          const alertMsg = rightMenu.alertMsg;
          await alertMsg.waitFor({ state: "visible", timeout: 15000 });
          const alertText = await alertMsg.innerText();
          console.log(`Error alert: "${alertText}"`);

          // Verify the alert indicates an error (not a success)
          const isError =
            alertText.toLowerCase().includes("error") ||
            alertText.toLowerCase().includes("unsupported") ||
            alertText.toLowerCase().includes("invalid") ||
            alertText.toLowerCase().includes("not supported") ||
            alertText.toLowerCase().includes("failed");
          await assert.assertTrue(isError, `Expected error message for unsupported file, got: "${alertText}"`);
          console.log("IXHS-4435: Unsupported file type upload produced appropriate error message");
        } finally {
          if (existsSync(invalidFilePath)) {
            unlinkSync(invalidFilePath);
            console.log(`Deleted invalid test file: ${invalidFilePath}`);
          }
        }
      }
    );

    test(
      "IXHS-4437: Verify file count after uploading files to code interpreter",
      {},
      async ({ rightMenu, assistantLibrary, assertionHelper, assert }) => {
        const filesToUpload = ["world.cpp", "hello_world.csv"];

        // Upload files using the existing helper
        await assertionHelper.uploadAndVerifyFiles(
          filesToUpload,
          assistantName,
          rightMenu.fileUploadCodeInterpreterBtn
        );

        // Re-open edit form and verify file count
        await assistantLibrary.editAssistant(assistantName);
        const fileCount = await rightMenu.checkFileCount();
        console.log(`File count after upload: ${fileCount}`);

        await assert.assertEquals(
          fileCount,
          filesToUpload.length,
          `Expected exactly ${filesToUpload.length} files, got ${fileCount}`
        );
        console.log(`IXHS-4437: File count (${fileCount}) matches expected (${filesToUpload.length})`);
      }
    );
  }
);
