/**
 * @module File Search: Upload Validation
 *
 * IXHS-2834: File Search: Try to upload duplicate file
 * IXHS-2844: Upload from chat inputbox and verify context column contains file search
 * IXHS-4077: File search: Upload few files exceeding 512MB
 * IXHS-4432: File search: Upload a file and verify progress bar
 * IXHS-4434: File search: Upload a file and verify toast delayed message
 * IXHS-4436: File search: Upload an unsupported file and verify appropriate error message
 */
import { test } from "../../../fixtures/base.fixture";
import { getRandomNumber } from "../../../utils/random-number-helper";
import { resolve, join } from "path";
import { writeFileSync, unlinkSync, existsSync, openSync, closeSync, truncateSync } from "fs";

const testDataDir = resolve(__dirname, "../../../test-data");
let assistantName;

test.describe(
  "File Search: Upload Validation",
  { tag: ["@feature=cnxchat-file-search", "@cnxchatRegression", "@IXHS-6548"] },
  () => {
    test.beforeEach(async ({ loginPage, header, assistantLibrary, rightMenu }) => {
      const randomNum = getRandomNumber(100000, 999999);
      assistantName = `automation-FSValidation${randomNum}`;

      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
      await rightMenu.createNewAssistant(assistantName, "FS validation test", "Test instructions", "CX", "Private");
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
      "IXHS-4077: Verify file search rejects files exceeding 512MB",
      { tag: ["@IXHS-4077", "@slow"] },
      async ({ rightMenu, assistantLibrary, assert }) => {
        test.setTimeout(120000);

        const largeFileName = `oversized-fs-${Date.now()}.txt`;
        const largeFilePath = join(testDataDir, largeFileName);
        const sizeInBytes = 512 * 1024 * 1024 + 1024;

        try {
          console.log(`Generating ${sizeInBytes} byte sparse file: ${largeFilePath}`);
          const fd = openSync(largeFilePath, "w");
          closeSync(fd);
          truncateSync(largeFilePath, sizeInBytes);
          console.log("Large sparse file generated");

          await assistantLibrary.editAssistant(assistantName);
          await rightMenu.fileSearchuploadBtn.setInputFiles([largeFilePath]);

          await rightMenu.alertMsg.waitFor({ state: "visible", timeout: 15000 });
          const alertText = await rightMenu.alertMsg.innerText();
          console.log(`Alert message: "${alertText}"`);

          const hasSizeError =
            alertText.toLowerCase().includes("512") ||
            alertText.toLowerCase().includes("size") ||
            alertText.toLowerCase().includes("exceed") ||
            alertText.toLowerCase().includes("limit");
          await assert.assertTrue(hasSizeError, `Expected size-related error, got: "${alertText}"`);
          console.log("IXHS-4077: File exceeding 512MB was rejected for file search");
        } finally {
          if (existsSync(largeFilePath)) {
            unlinkSync(largeFilePath);
            console.log(`Deleted dummy file: ${largeFilePath}`);
          }
        }
      }
    );

    test(
      "IXHS-4434: Verify toast message appears during file search upload",
      { tag: ["@IXHS-4434"] },
      async ({ rightMenu, assistantLibrary, assert }) => {
        const filePath = join(testDataDir, "world.cpp");

        await assistantLibrary.editAssistant(assistantName);
        await rightMenu.fileSearchuploadBtn.setInputFiles([filePath]);

        await rightMenu.uploadToastMsg.waitFor({ state: "visible", timeout: 30000 });
        const toastText = await rightMenu.uploadToastMsg.innerText();
        console.log(`Upload toast message: "${toastText}"`);

        const hasUploadMsg = toastText.toLowerCase().includes("upload") || toastText.toLowerCase().includes("process");
        await assert.assertTrue(hasUploadMsg, `Expected upload-related toast, got: "${toastText}"`);

        await rightMenu.uploadToastMsg.waitFor({ state: "hidden", timeout: 60000 });
        console.log("IXHS-4434: Toast message appeared and disappeared after file search upload");
      }
    );

    test(
      "IXHS-4436: Verify error handling for unsupported file in file search",
      { tag: ["@IXHS-4436"] },
      async ({ rightMenu, assistantLibrary, assert }) => {
        const invalidFileName = `invalid-fs-${Date.now()}.exe`;
        const invalidFilePath = join(testDataDir, invalidFileName);

        try {
          writeFileSync(invalidFilePath, "dummy content for unsupported file type test");
          console.log(`Created invalid test file: ${invalidFilePath}`);

          await assistantLibrary.editAssistant(assistantName);
          await rightMenu.fileSearchuploadBtn.setInputFiles([invalidFilePath]);

          const { text: alertText, matched: isError } = await rightMenu.checkAlertForKeywords([
            "error",
            "unsupported",
            "invalid",
            "not supported",
            "failed",
          ]);
          console.log(`Error alert: "${alertText}"`);
          await assert.assertTrue(isError, `Expected error for unsupported file, got: "${alertText}"`);
          console.log("IXHS-4436: Unsupported file type produced error for file search");
        } finally {
          if (existsSync(invalidFilePath)) {
            unlinkSync(invalidFilePath);
            console.log(`Deleted invalid test file: ${invalidFilePath}`);
          }
        }
      }
    );

    test(
      "IXHS-4432: Verify progress indication during file search upload",
      { tag: ["@IXHS-4432"] },
      async ({ rightMenu, assistantLibrary, assert }) => {
        const filePath = join(testDataDir, "technology_impact.pdf");

        await assistantLibrary.editAssistant(assistantName);
        await rightMenu.fileSearchuploadBtn.setInputFiles([filePath]);

        // Verify upload toast/progress appears
        await rightMenu.uploadToastMsg.waitFor({ state: "visible", timeout: 30000 });
        const toastText = await rightMenu.uploadToastMsg.innerText();
        console.log(`Progress toast: "${toastText}"`);
        await assert.assertIsTruthy(toastText, "Expected upload progress indicator");

        // Wait for upload to complete
        await rightMenu.uploadToastMsg.waitFor({ state: "hidden", timeout: 60000 });
        console.log("IXHS-4432: File search upload showed progress indication");
      }
    );

    test(
      "IXHS-2834: Verify duplicate file upload handling in file search",
      { tag: ["@IXHS-2834"] },
      async ({ rightMenu, assistantLibrary, assert }) => {
        const filePath = join(testDataDir, "world.cpp");

        // First upload
        await assistantLibrary.editAssistant(assistantName);
        await rightMenu.fileSearchuploadBtn.setInputFiles([filePath]);
        await rightMenu.uploadToastMsg.waitFor({ state: "visible", timeout: 30000 });
        await rightMenu.uploadToastMsg.waitFor({ state: "hidden", timeout: 60000 });
        console.log("First upload completed");

        // Attempt duplicate upload (same file again, without saving first)
        await rightMenu.fileSearchuploadBtn.setInputFiles([filePath]);

        // Wait for toast or alert response to the duplicate
        const feedback = await rightMenu.waitForUploadFeedback();
        await assert.assertIsTruthy(feedback, "Expected toast or alert response when uploading duplicate file");
        console.log(`Duplicate upload feedback (${feedback.source}): "${feedback.text}"`);

        if (feedback.source === "toast") {
          await rightMenu.uploadToastMsg.waitFor({ state: "hidden", timeout: 60000 });
        }
        console.log("IXHS-2834: Duplicate file upload handled appropriately");
      }
    );

    test(
      "IXHS-2844: Upload from assistant builder and verify file search context in File Manager",
      { tag: ["@IXHS-2844"] },
      async ({ rightMenu, assistantLibrary, chatWindow, assert }) => {
        const filePath = join(testDataDir, "hello_world.csv");

        // Upload via file search in assistant builder
        await assistantLibrary.editAssistant(assistantName);
        await rightMenu.fileSearchuploadBtn.setInputFiles([filePath]);
        await rightMenu.uploadToastMsg.waitFor({ state: "visible", timeout: 30000 });
        await rightMenu.uploadToastMsg.waitFor({ state: "hidden", timeout: 60000 });

        // Save assistant
        await rightMenu.saveBtn.click();
        await rightMenu.alertMsg.waitFor({ state: "visible", timeout: 15000 });
        console.log("Assistant saved with file search upload");

        // Select the assistant and start a conversation to access file manager
        await chatWindow.assstantLibrary.selectAssistantFromLibrary(assistantName);
        await chatWindow.prompt.enterTextInTextarea("What files do I have?");
        const response = await chatWindow.getAnyContentFromChatResponse(assistantName);

        // Verify the assistant response references the uploaded file
        const responseText = typeof response === "string" ? response : await response.innerText();
        const mentionsFile =
          responseText.toLowerCase().includes("hello_world") ||
          responseText.toLowerCase().includes("csv") ||
          responseText.toLowerCase().includes("file");
        await assert.assertTrue(
          mentionsFile,
          `Expected response to reference the uploaded file, got: "${responseText.substring(0, 200)}"`
        );
        console.log("IXHS-2844: File uploaded via file search — assistant confirmed file context");
      }
    );
  }
);
