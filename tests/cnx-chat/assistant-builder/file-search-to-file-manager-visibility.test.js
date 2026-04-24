/**
 * @module File Search: Chat with Files (Part 4)
 *
 * IXHS-5673: File Manager [File Search]: Verify uploaded file under File Search is seen in File Manager
 *
 * Per-extension chat-with-files coverage (IXHS-5655..IXHS-5659) was removed
 * as a duplicate of `tests/cnx-chat/data/UploadFileAndAnalyze.test.js`,
 * the source-of-truth for "attach file of type X in chat and verify the
 * assistant's read response". Only the File Search ↔ File Manager
 * cross-visibility scenario — distinct from a plain read — remains here.
 */
import { test } from "../../../fixtures/base.fixture";
import { getRandomNumber } from "../../../utils/random-number-helper";
import { resolve } from "path";

const testDataDir = resolve(__dirname, "../../../test-data");

let createdAssistantName = null;

test.describe(
  "File Search: Chat with Files (Part 4)",
  { tag: ["@feature=cnxchat-file-search", "@cnxchatRegression", "@fileUpload", "@IXHS-6561"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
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
    // IXHS-5673: Upload file via File Search, verify it appears in File Manager
    test(
      "IXHS-5673: File Manager: Verify uploaded file under File Search is seen in File Manager",
      { tag: ["@IXHS-5673", "@cnxgpt-release-2.0"] },
      async ({ rightMenu, header, assistantLibrary, assert }) => {
        const randomNum = getRandomNumber(100000, 999999);
        createdAssistantName = `automation-FSFM${randomNum}`;
        const assistantName = createdAssistantName;
        const uploadFileName = "quickSort.js";

        // Create assistant
        await header.createAssistantBtn.waitFor({ state: "visible" });
        await header.createAssistantBtn.click();
        await assistantLibrary.expandAssistantBuilderIfCollapsed();
        await rightMenu.createNewAssistant(assistantName, "FS to FM test", "Test instructions", "CX", "Private");
        console.log(`Created assistant: ${assistantName}`);

        // Edit assistant and upload a file via file search
        await assistantLibrary.editAssistant(assistantName);
        await rightMenu.fileSearchuploadBtn.setInputFiles([resolve(testDataDir, uploadFileName)]);

        // Wait for upload toast to appear and complete
        await rightMenu.uploadToastMsg.waitFor({ state: "visible", timeout: 30000 });
        const toastText = await rightMenu.uploadToastMsg.innerText();
        console.log(`Upload toast: "${toastText}"`);
        await rightMenu.uploadToastMsg.waitFor({ state: "hidden", timeout: 60000 });

        // Save the assistant after upload
        await rightMenu.saveBtn.click();
        await rightMenu.page.waitForLoadState("domcontentloaded");

        // Select the assistant to enter conversation view (File Manager requires active chat context)
        await assistantLibrary.selectAssistantFromLibrary(assistantName);
        await rightMenu.page.waitForLoadState("networkidle");

        // Open File Manager panel — click the button directly with increased timeout
        await rightMenu.fileManagerBtn.waitFor({ state: "attached", timeout: 15000 });
        await rightMenu.fileManagerBtn.click({ force: true });

        // Verify the file is visible in File Manager
        const fileVisible = await rightMenu.isFileVisibleInFileManager(uploadFileName);
        await assert.assertTrue(
          fileVisible,
          `Expected "${uploadFileName}" to be visible in File Manager after File Search upload`
        );
        console.log(`IXHS-5673: File "${uploadFileName}" verified in File Manager`);
      }
    );
  }
);
