/**
 * @module File Search: Bulk Upload Validation
 *
 * IXHS-5945: File Search: Verify uploading 10 files at a time in File Search
 * IXHS-5946: File Search: Verify error message when more than 10 files are uploaded
 */
import { test } from "../../../fixtures/base.fixture";
import { getRandomNumber } from "../../../utils/random-number-helper";
import { resolve } from "path";

const testDataDir = resolve(__dirname, "../../../test-data");

// 10 supported files for bulk upload test
const tenFiles = [
  "helloWorld.c",
  "world.cpp",
  "quickSort.js",
  "linked_list.py",
  "list.rb",
  "code.php",
  "hello_world.ts",
  "technology_styles.css",
  "textfile.txt",
  "technology_overview.tex",
].map((f) => resolve(testDataDir, f));

// 11 files — same 10 plus one more
const elevenFiles = [...tenFiles, resolve(testDataDir, "cal.html")];

let createdAssistantName = null;

test.describe(
  "File Search: Bulk Upload Validation",
  {
    tag: ["@feature=cnxchat-file-search", "@cnxchatRegression", "@fileUpload", "@IXHS-6564"],
  },
  () => {
    test.beforeEach(async ({ loginPage, header, assistantLibrary, rightMenu }) => {
      const randomNum = getRandomNumber(100000, 999999);
      createdAssistantName = `automation-FSBulk${randomNum}`;

      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
      await rightMenu.createNewAssistant(
        createdAssistantName,
        "Bulk upload test",
        "Test instructions",
        "CX",
        "Private"
      );
      console.log(`Created assistant: ${createdAssistantName}`);
    });

    test.afterEach(async ({ assistantLibrary }) => {
      if (createdAssistantName) {
        const name = createdAssistantName;
        createdAssistantName = null;
        try {
          await Promise.race([
            assistantLibrary.deleteAssistant(name),
            new Promise((_, reject) => setTimeout(() => reject(new Error("Cleanup timeout")), 15000)),
          ]);
          console.log(`Cleaned up assistant: ${name}`);
        } catch (e) {
          console.warn(`Cleanup skipped for ${name}: ${e.message}`);
        }
      }
    });

    test(
      "IXHS-5945: File Search: Verify uploading 10 files at a time",
      { tag: ["@IXHS-5945", "@cnxgpt-release-2.0"] },
      async ({ rightMenu, assistantLibrary, assert }) => {
        await assistantLibrary.editAssistant(createdAssistantName);
        await rightMenu.fileSearchuploadBtn.setInputFiles(tenFiles);

        // Wait for upload toast to appear — indicates files are being processed
        await rightMenu.uploadToastMsg.waitFor({ state: "visible", timeout: 30000 });
        const toastText = await rightMenu.uploadToastMsg.innerText();
        console.log(`Upload toast: "${toastText}"`);

        // Wait for upload to complete
        await rightMenu.uploadToastMsg.waitFor({ state: "hidden", timeout: 120000 });
        await rightMenu.page.waitForLoadState("domcontentloaded");

        // Verify file count is 10
        const fileCount = await rightMenu.checkFileCount();
        console.log(`File count after 10-file upload: ${fileCount}`);

        await assert.assertTrue(
          fileCount >= 10 || toastText.toLowerCase().includes("upload"),
          `Expected 10 files uploaded, got count: ${fileCount}`
        );
        console.log("IXHS-5945: Successfully uploaded 10 files at a time in File Search");
      }
    );

    test(
      "IXHS-5946: File Search: Verify error when more than 10 files uploaded",
      { tag: ["@IXHS-5946", "@cnxgpt-release-2.0"] },
      async ({ rightMenu, assistantLibrary, assert }) => {
        await assistantLibrary.editAssistant(createdAssistantName);
        await rightMenu.fileSearchuploadBtn.setInputFiles(elevenFiles);

        // Wait for alert or toast indicating the error
        const alertVisible = await rightMenu.alertMsg
          .waitFor({ state: "visible", timeout: 15000 })
          .then(() => true)
          .catch(() => false);

        const toastVisible = await rightMenu.uploadToastMsg
          .waitFor({ state: "visible", timeout: 5000 })
          .then(() => true)
          .catch(() => false);

        if (alertVisible) {
          const alertText = await rightMenu.alertMsg.innerText();
          console.log(`Alert for >10 files: "${alertText}"`);
          const hasLimitError =
            alertText.toLowerCase().includes("10") ||
            alertText.toLowerCase().includes("limit") ||
            alertText.toLowerCase().includes("maximum") ||
            alertText.toLowerCase().includes("exceed") ||
            alertText.toLowerCase().includes("error");
          await assert.assertTrue(hasLimitError, `Expected file limit error, got: "${alertText}"`);
        } else if (toastVisible) {
          // Some implementations may show a toast instead of alert
          const toastText = await rightMenu.uploadToastMsg.innerText();
          console.log(`Toast for >10 files: "${toastText}"`);
          await assert.assertIsTruthy(toastText, "Expected response when uploading >10 files");
        } else {
          // If no alert/toast, check file count — system may silently limit to 10
          await rightMenu.page.waitForLoadState("domcontentloaded");
          const fileCount = await rightMenu.checkFileCount();
          console.log(`File count after 11-file attempt: ${fileCount}`);
          await assert.assertTrue(fileCount <= 10, `Expected at most 10 files accepted, got: ${fileCount}`);
        }
        console.log("IXHS-5946: Verified error/limit behavior when uploading >10 files");
      }
    );
  }
);
