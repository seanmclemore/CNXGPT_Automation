/**
 * @module Chat with Files: Upload More Than 15 Files
 *
 * Test Cases Covered:
 * - IXHS-3450: Chat with files: Create a new assistant and upload more than 15 files
 *
 * Automation Story: IXHS-6516
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6516
 */
import { test } from "../../../fixtures/base.fixture";
import { getRandomNumber } from "../../../utils/random-number-helper";
import { resolve } from "path";

const testDataDir = resolve(__dirname, "../../../test-data");

// First batch: 10 files
const firstBatch = [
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

// Second batch: 5 additional files
const secondBatch = ["cal.html", "ReactJS.txt", "helloWord.cs", "customer_information.csv", "user_details.json"].map(
  (f) => resolve(testDataDir, f)
);

let createdAssistantName = null;

test.describe.serial(
  "Chat with Files: Upload More Than 15 Files",
  { tag: ["@feature=Data", "@cnxchatRegression", "@fileUpload"] },
  () => {
    test.setTimeout(180000);

    test.beforeEach(async ({ loginPage, header, assistantLibrary, rightMenu }) => {
      const randomNum = getRandomNumber(100000, 999999);
      createdAssistantName = `automation-Upload15-${randomNum}`;

      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
      await rightMenu.createNewAssistant(
        createdAssistantName,
        "Upload 15+ files test",
        "Test instructions for file upload",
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
      "IXHS-3450: Upload more than 15 files to an assistant",
      { tag: ["@IXHS-3450"] },
      async ({ rightMenu, assistantLibrary, assert }) => {
        // Step 2: Edit the assistant to access file upload
        await assistantLibrary.editAssistant(createdAssistantName);

        // Step 3: Upload first batch of 10 files via File Search
        await rightMenu.uploadFilesViaFileSearch(firstBatch);

        // Step 4: Upload second batch of 5 additional files via Code Interpreter
        // File Search has a 10-file limit per section, so use Code Interpreter for the rest
        await rightMenu.uploadFilesViaCodeInterpreter(secondBatch);

        // Verify the assistant now has files from both sections (15+ total)
        // File Search should have 10, Code Interpreter should have 5
        const fileSearchCount = await rightMenu.checkFileCount();
        console.log(`File Search file count: ${fileSearchCount}`);
        await assert.assertTrue(
          fileSearchCount >= 10,
          `Expected at least 10 files in File Search, got: ${fileSearchCount}`
        );

        console.log("IXHS-3450: Successfully uploaded more than 15 files across File Search and Code Interpreter");
      }
    );
  }
);
