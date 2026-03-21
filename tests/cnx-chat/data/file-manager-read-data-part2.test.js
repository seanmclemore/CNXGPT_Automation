/**
 * @module Data - File Manager (Part 2)
 *
 * Tests the File Manager feature by uploading various file types
 * and verifying the assistant can read and analyze the content.
 *
 * Test Cases Covered:
 * - IXHS-172: Upload and read .md file
 * - IXHS-173: Upload and read .json file
 * - IXHS-174: Upload and read .html file
 * - IXHS-175: Upload and read .csv file
 * - IXHS-176: Upload and read .css file
 * - IXHS-177: Upload and read .cpp file
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6533
 */

import { test } from "../../../fixtures/base.fixture";
import { join, resolve } from "path";
import { readFileSync } from "fs";

const testDataDir = resolve(__dirname, "../../../test-data");
const assistantsFilePath = join(testDataDir, "assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;

const fileTestArray = [
  {
    extension: ".md",
    filePath: resolve(testDataDir, "README.md"),
    code: "Read and analyze the data in the attached md file",
    searchText: /automation|framework|API|test/i,
    tag: "@IXHS-172",
  },
  {
    extension: ".json",
    filePath: resolve(testDataDir, "small_object.json"),
    code: "Read and analyze the data in the attached json file",
    searchText: /Hello World|message/i,
    tag: "@IXHS-173",
  },
  {
    extension: ".html",
    filePath: resolve(testDataDir, "cal.html"),
    code: "Read and analyze the data in the attached html file",
    searchText: /html|calendar|page|head|body/i,
    tag: "@IXHS-174",
  },
  {
    extension: ".csv",
    filePath: resolve(testDataDir, "hello_world.csv"),
    code: "Read and analyze the data in the attached csv file",
    searchText: /Hello.*World|Message|csv|row|column/i,
    tag: "@IXHS-175",
  },
  {
    extension: ".css",
    filePath: resolve(testDataDir, "technology_styles.css"),
    code: "Read and describe the styles in the attached CSS file",
    searchText: /font|style|css|body|Arial/i,
    tag: "@IXHS-176",
  },
  {
    extension: ".cpp",
    filePath: resolve(testDataDir, "world.cpp"),
    code: "Read and analyze the code in the attached cpp file",
    searchText: /Hello|World|stdio|printf|main|program|include/i,
    tag: "@IXHS-177",
  },
];

test.describe(
  "TC: File Manager read data (Part 2)",
  { tag: ["@feature=file-manager", "@cnxchatRegression", "@fileUpload", "@IXHS-6533"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    fileTestArray.forEach((fileObj) => {
      assistants.forEach((assistant) => {
        test(
          `${fileObj.tag.replace("@", "")}: File Manager: Read ${fileObj.extension} file ${assistant}`,
          { tag: [fileObj.tag], retries: 1 },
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
