/**
 * @module Data - File Manager (Part 1)
 *
 * Tests the File Manager feature by uploading various file types
 * and verifying the assistant can read and analyze the content.
 *
 * Test Cases Covered:
 * - IXHS-166: Upload and read .xml file
 * - IXHS-167: Upload and read .xlsx file
 * - IXHS-168: Upload and read .txt file
 * - IXHS-169: Upload and read .pptx file
 * - IXHS-170: Upload and read .png image
 * - IXHS-171: Upload and read .pdf file
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6528
 */

import { test } from "../../../fixtures/base.fixture";
import { join, resolve } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;

const fileTestArray = [
  {
    extension: ".xml",
    filePath: resolve(__dirname, "../../../test-data/cucumber.xml"),
    code: "Read and analyze the data in the attached xml file",
    searchText: /cucumber|test|scenario|feature/i,
    tag: "@IXHS-166",
  },
  {
    extension: ".xlsx",
    filePath: resolve(__dirname, "../../../test-data/AICOP_timebooking.xlsx"),
    code: "Read and analyze the data in the attached xlsx file",
    searchText: /Name|Daily work hour|employee/i,
    tag: "@IXHS-167",
  },
  {
    extension: ".txt",
    filePath: resolve(__dirname, "../../../test-data/ReactJS.txt"),
    code: "Read and analyze the data in the attached txt file",
    searchText: /react|JavaScript library|Facebook/i,
    tag: "@IXHS-168",
  },
  {
    extension: ".pptx",
    filePath: resolve(__dirname, "../../../test-data/Python_Data_Structures_Overview.pptx"),
    code: "Read and analyze the data in the attached pptx file",
    searchText: /data structures in Python|Tuples|Lists/i,
    tag: "@IXHS-169",
  },
  {
    extension: ".png",
    filePath: resolve(__dirname, "../../../test-data/img.png"),
    code: "Read and describe the attached png image",
    searchText: /flag of the United States|50 states|13 stripes|flag|uploaded image/i,
    tag: "@IXHS-170",
  },
  {
    extension: ".pdf",
    filePath: resolve(__dirname, "../../../test-data/technology_impact.pdf"),
    code: "Read and extract the data from the attached PDF file",
    searchText: /impact of technology|Access to Information/i,
    tag: "@IXHS-171",
  },
];

test.describe(
  "TC: File Manager read data",
  { tag: ["@feature=file-manager", "@cnxchatRegression", "@fileUpload", "@IXHS-6528"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    fileTestArray.forEach((fileObj) => {
      assistants.forEach((assistant) => {
        test(
          `File Manager: Read ${fileObj.extension} file ${assistant}`,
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

    test.afterEach(async ({ page }) => {
      await page.close();
    });
  }
);
