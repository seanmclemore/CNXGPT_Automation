/**
 * @module File Search: Chat with Files (Part 3)
 *
 * IXHS-5648: Chat with files [File Search]: Attach a json file and verify response
 * IXHS-5651: Chat with files [File Search]: Attach a php file and verify response
 * IXHS-5652: Chat with files [File Search]: Attach a pptx file and verify response
 * IXHS-5653: Chat with files [File Search]: Attach a py file and verify response
 * IXHS-5654: Chat with files [File Search]: Attach a rb file and verify response
 */
import { test } from "../../../fixtures/base.fixture";
import { resolve } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = resolve(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;
const testDataDir = resolve(__dirname, "../../../test-data");

// Data-driven chat-with-files tests
const chatFileTests = [
  {
    extension: ".json",
    filePath: resolve(testDataDir, "fileName.json"),
    code: "Read and analyze the attached json file",
    searchText: /json|fileName|quickSort|linked_list|array|file/i,
    tag: "@IXHS-5648",
  },
  {
    extension: ".php",
    filePath: resolve(testDataDir, "code.php"),
    code: "Read and analyze the attached php file",
    searchText: /php|mysqli|connection|database|localhost|servername/i,
    tag: "@IXHS-5651",
  },
  {
    extension: ".pptx",
    filePath: resolve(testDataDir, "Python_Data_Structures_Overview.pptx"),
    code: "Read and extract the data from the attached pptx file",
    searchText: /python|data structure|overview|list|tuple|dictionary|set/i,
    tag: "@IXHS-5652",
  },
  {
    extension: ".py",
    filePath: resolve(testDataDir, "linked_list.py"),
    code: "Read and analyze the attached py file",
    searchText: /python|linked.?list|node|class|append|delete|head/i,
    tag: "@IXHS-5653",
  },
  {
    extension: ".rb",
    filePath: resolve(testDataDir, "list.rb"),
    code: "Read and analyze the attached rb file",
    searchText: /ruby|list|array|delete|each|puts|element/i,
    tag: "@IXHS-5654",
  },
];

test.describe(
  "File Search: Chat with Files (Part 3)",
  {
    tag: ["@feature=cnxchat-file-search", "@cnxchatRegression", "@fileUpload", "@IXHS-6556"],
  },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    // Data-driven: attach file in chat and verify AI response (IXHS-5648 to IXHS-5654)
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
  }
);
