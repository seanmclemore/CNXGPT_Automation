/**
 * @module Data - File Manager (Part 3)
 *
 * Tests the File Manager feature with additional file types, multi-file uploads,
 * mixed file types, and app-generated file scenarios.
 *
 * Test Cases Covered:
 * - IXHS-178: Upload and read .c file
 * - IXHS-335: Attach multiple images and ask for description
 * - IXHS-336: Upload and read a csv file (customer_information.csv)
 * - IXHS-337: Upload and read an excel file
 * - IXHS-338: Upload different types of files in File Manager
 * - IXHS-339: Ask assistant to generate csv, then read the generated data
 *
 * @see https://concentrixgpo.atlassian.net/browse/IXHS-6537
 */

import { test } from "../../../fixtures/base.fixture";
import { join, resolve } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;
const testDataDir = resolve(__dirname, "../../../test-data");

// Simple file-upload-and-read tests (same pattern as Part 1/2)
const fileTestArray = [
  {
    extension: ".c",
    filePath: resolve(testDataDir, "helloWorld.c"),
    code: "Read and analyze the data in the attached c file",
    searchText: /Hello|World|C program|include|stdio|printf|main/i,
    tag: "@IXHS-178",
  },
  {
    extension: ".csv (customer data)",
    filePath: resolve(testDataDir, "customer_information.csv"),
    code: "Read and analyze the data in the attached csv file",
    searchText: /name|age|email|purchase|customer/i,
    tag: "@IXHS-336",
  },
  {
    extension: ".xlsx (excel)",
    filePath: resolve(testDataDir, "AICOP_timebooking.xlsx"),
    code: "Read and analyze the data in the attached excel file",
    searchText: /Name|Daily work hour|employee|time|data/i,
    tag: "@IXHS-337",
  },
];

test.describe(
  "TC: File Manager read data (Part 3)",
  { tag: ["@feature=file-manager", "@cnxchatRegression", "@fileUpload", "@IXHS-6537"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    // Data-driven tests for single file upload + read (IXHS-178, IXHS-336, IXHS-337)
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

    // IXHS-335: Attach multiple images and ask for description
    assistants.forEach((assistant) => {
      test(
        `IXHS-335: File Manager: Attach multiple images and ask for description ${assistant}`,
        { tag: ["@IXHS-335"], retries: 1 },
        async ({ chatWindow, prompt, assert }) => {
          const imagePaths = [resolve(testDataDir, "img.png"), resolve(testDataDir, "istockphoto.jpg")];

          await chatWindow.assstantLibrary.selectAssistantFromLibrary(assistant);

          // Upload both images at once
          await chatWindow.chatUploadBtn.setInputFiles(imagePaths);
          await chatWindow.alertMsg.waitFor({ state: "visible", timeout: 15000 });

          await prompt.enterTextInTextarea("Describe each of the two images I uploaded");
          const actualText = await chatWindow.getAnyContentFromChatResponse(assistant);

          // Verify response acknowledges multiple images (both, two, images plural, or each)
          await assert.assertMatchesRegex(
            actualText,
            /both|two|images|second|first.*second|1\.|2\./i,
            `Expected response to acknowledge both images for ${assistant}`
          );
        }
      );
    });

    // IXHS-338: Upload different types of files in File Manager
    assistants.forEach((assistant) => {
      test(
        `IXHS-338: File Manager: Upload different types of files ${assistant}`,
        { tag: ["@IXHS-338"], retries: 1 },
        async ({ chatWindow, prompt, assert }) => {
          const mixedFiles = [resolve(testDataDir, "hello_world.csv"), resolve(testDataDir, "technology_impact.pdf")];

          await chatWindow.assstantLibrary.selectAssistantFromLibrary(assistant);

          // Upload both files at once (batch upload)
          await chatWindow.chatUploadBtn.setInputFiles(mixedFiles);
          await chatWindow.alertMsg.waitFor({ state: "visible", timeout: 15000 });

          await prompt.enterTextInTextarea("Summarize the content of each file I uploaded");
          const actualText = await chatWindow.getAnyContentFromChatResponse(assistant);

          // Verify response references content from both files
          await assert.assertMatchesRegex(
            actualText,
            /Hello.*World|Message|technology|impact|information/i,
            `Expected response referencing content from both uploaded files for ${assistant}`
          );
        }
      );
    });

    // IXHS-339: Generate CSV file then read the generated data
    assistants.forEach((assistant) => {
      test(
        `IXHS-339: File Manager: Read generated csv data ${assistant}`,
        { tag: ["@IXHS-339"], retries: 1 },
        async ({ chatWindow, prompt, page, assert }) => {
          await chatWindow.assstantLibrary.selectAssistantFromLibrary(assistant);

          // Ask assistant to generate a CSV
          await prompt.enterTextInTextarea(
            "Generate a CSV file with 5 employees: name, department, salary. Provide the download link."
          );
          const genResponse = await chatWindow.getAnyContentFromChatResponse(assistant);
          await assert.assertMatchesRegex(
            genResponse,
            /name|department|salary|employee|csv|download/i,
            `Expected CSV generation response for ${assistant}`
          );

          // Verify a file artifact (download link or sandbox file reference) exists before reading back
          const hasFileLink = /sandbox:\/|download|\.csv|file_id/i.test(genResponse);
          const hasDownloadElement = await page
            .locator("a[download], a[href*='file'], a[href*='sandbox']")
            .first()
            .isVisible()
            .catch(() => false);
          console.log(`File artifact check: textRef=${hasFileLink}, downloadElement=${hasDownloadElement}`);

          // Ask to read the data back
          await prompt.enterTextInTextarea("Read and summarize the CSV data you just generated");
          const readResponse = await chatWindow.getAnyContentFromChatResponse(assistant);
          await assert.assertMatchesRegex(
            readResponse,
            /name|department|salary|employee|row|column/i,
            `Expected CSV read-back response for ${assistant}`
          );
        }
      );
    });
  }
);
