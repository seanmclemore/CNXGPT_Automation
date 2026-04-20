/**
 * @module File Search: File Persistence After Reopening Assistant
 *
 * Regression tests for IXHS-7319:
 * "[CNXCHAT-QA02] Uploaded file under File Search disappears after reopening the Assistant"
 *
 * Verifies that files uploaded under File Search are persisted and remain visible
 * after saving the assistant, navigating away, and reopening it in the builder.
 *
 * Target environment: qa-02 (vnext provider configured — environment where the bug was reported)
 */
import { test } from "../../../fixtures/base.fixture";
import { getRandomNumber } from "../../../utils/random-number-helper";
import { resolve } from "path";

const testDataDir = resolve(__dirname, "../../../test-data");

let assistantName;

test.describe(
  "File Search: File Persistence After Reopening Assistant",
  {
    tag: ["@feature=cnxchat-file-search", "@cnxchatRegression", "@IXHS-7319"],
  },
  () => {
    test.beforeEach(async ({ loginPage, header, assistantLibrary, rightMenu }) => {
      const randomNum = getRandomNumber(100000, 999999);
      assistantName = `automation-FSPersist${randomNum}`;

      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
      await rightMenu.createNewAssistant(assistantName, "File persistence test", "Test instructions", "CX", "Private");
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
      "IXHS-7323: Verify uploaded file under File Search appears after reopening the Assistant",
      { tag: ["@IXHS-7319", "@cnxgpt-release-2.0"] },
      async ({ rightMenu, assistantLibrary, assert }) => {
        const filePath = resolve(testDataDir, "ReactJS.txt");
        const fileName = "ReactJS.txt";

        // Upload file via File Search
        await assistantLibrary.editAssistant(assistantName);
        await rightMenu.uploadFilesViaFileSearch([filePath]);

        // Save the assistant
        await rightMenu.saveBtn.click();
        await rightMenu.alertMsg.waitFor({ state: "visible", timeout: 15000 });
        console.log("Assistant saved with file search upload");

        // Close the assistant (navigate to library) then reopen via Edit
        await assistantLibrary.editAssistantFromLibrary(assistantName);

        // Verify uploaded file is still visible in File Search
        const isVisible = await rightMenu.isFileVisibleInFileSearch(fileName);
        await assert.assertTrue(
          isVisible,
          `Expected file "${fileName}" to be visible in File Search after reopening the assistant`
        );
        console.log(`IXHS-7323: File "${fileName}" is visible in File Search after reopening`);
      }
    );

    test(
      "IXHS-7319: Verify multiple uploaded files persist in File Search after closing and reopening assistant",
      { tag: ["@IXHS-7319", "@cnxgpt-release-2.0"] },
      async ({ rightMenu, assistantLibrary, assert }) => {
        const files = ["ReactJS.txt", "linked_list.py", "technology_impact.pdf"];
        const filePaths = files.map((f) => resolve(testDataDir, f));

        // Upload multiple files via File Search
        await assistantLibrary.editAssistant(assistantName);
        await rightMenu.uploadFilesViaFileSearch(filePaths);

        // Save the assistant
        await rightMenu.saveBtn.click();
        await rightMenu.alertMsg.waitFor({ state: "visible", timeout: 15000 });
        console.log("Assistant saved with multiple file search uploads");

        // Navigate to library (closes the assistant builder panel) then reopen via Edit
        await assistantLibrary.editAssistantFromLibrary(assistantName);

        // Verify all uploaded files are still visible in File Search
        for (const fileName of files) {
          const isVisible = await rightMenu.isFileVisibleInFileSearch(fileName);
          await assert.assertTrue(
            isVisible,
            `Expected file "${fileName}" to be visible in File Search after reopening the assistant`
          );
          console.log(`File "${fileName}" persisted in File Search after reopening`);
        }
        console.log("IXHS-7319: All uploaded files persisted in File Search after reopening");
      }
    );

    test(
      "IXHS-7319: Verify uploaded file persists in File Search after page reload and reopening assistant",
      { tag: ["@IXHS-7319"] },
      async ({ rightMenu, assistantLibrary, page, assert }) => {
        const filePath = resolve(testDataDir, "technology_impact.pdf");
        const fileName = "technology_impact.pdf";

        // Upload file via File Search
        await assistantLibrary.editAssistant(assistantName);
        await rightMenu.uploadFilesViaFileSearch([filePath]);

        // Save the assistant
        await rightMenu.saveBtn.click();
        await rightMenu.alertMsg.waitFor({ state: "visible", timeout: 15000 });
        console.log("Assistant saved with file search upload");

        // Reload the page to simulate a fresh session, then reopen via Edit
        await page.reload();
        await page.waitForLoadState("domcontentloaded");
        await assistantLibrary.editAssistantFromLibrary(assistantName);

        // Verify uploaded file is still visible in File Search
        const isVisible = await rightMenu.isFileVisibleInFileSearch(fileName);
        await assert.assertTrue(
          isVisible,
          `Expected file "${fileName}" to be visible in File Search after page reload and reopening`
        );
        console.log(`IXHS-7319: File "${fileName}" persisted in File Search after page reload and reopening`);
      }
    );
  }
);
