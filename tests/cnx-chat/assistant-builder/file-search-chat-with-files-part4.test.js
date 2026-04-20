/**
 * @module File Search: Chat with Files (Part 4)
 *
 * IXHS-5655: Chat with files [File Search]: Attach a tex file and verify response
 * IXHS-5656: Chat with files [File Search]: Attach a txt file and verify response
 * IXHS-5657: Chat with files [File Search]: Attach a css file and verify response
 * IXHS-5658: Chat with files [File Search]: Attach a js file and verify response
 * IXHS-5659: Chat with files [File Search]: Attach a ts file and verify response
 * IXHS-5673: File Manager [File Search]: Verify uploaded file under File Search is seen in File Manager
 */
import { test } from "../../../fixtures/base.fixture";
import { getRandomNumber } from "../../../utils/random-number-helper";
import { resolve } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = resolve(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;
const testDataDir = resolve(__dirname, "../../../test-data");

// Data-driven chat-with-files tests
const chatFileTests = [
  {
    extension: ".tex",
    filePath: resolve(testDataDir, "technology_overview.tex"),
    code: "Read and analyze the attached tex file",
    searchText: /tex|latex|technology|document|article|section|introduction/i,
    tag: "@IXHS-5655",
  },
  {
    extension: ".txt",
    filePath: resolve(testDataDir, "textfile.txt"),
    code: "Read and analyze the attached txt file",
    searchText: /name|role|product|analyst|location|email|phone/i,
    tag: "@IXHS-5656",
  },
  {
    extension: ".css",
    filePath: resolve(testDataDir, "technology_styles.css"),
    code: "Read and analyze the attached css file",
    searchText: /css|style|body|header|footer|button|font|color|padding/i,
    tag: "@IXHS-5657",
  },
  {
    extension: ".js",
    filePath: resolve(testDataDir, "quickSort.js"),
    code: "Read and analyze the attached js file",
    searchText: /javascript|quickSort|sort|pivot|array|function|recursive/i,
    tag: "@IXHS-5658",
  },
  {
    extension: ".ts",
    filePath: resolve(testDataDir, "hello_world.ts"),
    code: "Read and analyze the attached ts file",
    searchText: /typescript|hello|world|console|log|script/i,
    tag: "@IXHS-5659",
  },
];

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

    // Data-driven: attach file in chat and verify AI response (IXHS-5655 to IXHS-5659)
    chatFileTests.forEach((fileObj) => {
      assistants.forEach((assistant) => {
        test(
          `${fileObj.tag.replace("@", "")}: Chat with files: Attach ${fileObj.extension} file ${assistant}`,
          { tag: [fileObj.tag, "@cnxgpt-release-2.0"], retries: 1 },
          async ({ chatWindow, assert }) => {
            await chatWindow.selectAssistantAndUploadFile(assistant, fileObj.filePath, fileObj.code);
            const actualText = await chatWindow.getAnyContentFromChatResponse(assistant);
            await assert.assertMatchesRegex(
              actualText,
              fileObj.searchText,
              `Expected ${fileObj.extension} content pattern not found in response for ${assistant}`
            );
          }
        );
      });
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
