/**
 * @module Data - Chat with Files
 *
 * This module tests the generate code using various assistants.
 * The test suite includes:
 * 1. **Setup**: Initializes a session and page components before each test.
 * 2. **Test Cases Covered**:
 * **Chat with files: Attach .csv file and ask to analyze it**: - Test Case HGPT-314
 * **Chat with files: Attach .py file and ask to analyze it** - Test Case HGPT-344
 * **Chat with files: Attach .docx file and ask to analyze it** - Test Case HGPT-315
 * **Chat with files: Attach .html file and ask to analyze it** - test Case HGPT-317
 * **Chat with files: Attach image file and ask to analyze it** - Test Case HGPT-318
 * **Chat with files: Attach .java file and ask to analyze it** - Test Case HGPT-319
 * **Chat with files: Attach .json file and ask to analyze it** - Test Case HGPT-320
 * **Chat with files: Attach .pdf file and ask to analyze it ** - Test Case HGPT-321
 * **Chat with files: Attach .xlsx file and ask to analyze it** - Test Case HGPT-324
 * **Chat with files: Attach .xml file and ask to analyze it** - Test Case HGPT-325
 * **Chat with files: Attach .zip file and ask to analyze it** - Test Case HGPT-326
 * **Chat with files: Attach .c file and ask to analyze it** - Test Case HGPT-178
 * **Chat with files: Attach .png file and ask to analyze it** - Test Case HGPT-323
 * **Chat with files: Attach .gif file and ask to analyze it** - Test Case HGPT-316
 * **Chat with files: Attach .pptx file and ask to analyze it** - Test Case HGPT-169
 * **Chat with files: Attach .txt file and ask to analyze it** - Test Case HGPT-168
 * **Chat with files: Attach .css file and ask to analyze it** - Test Case HGPT-176
 * **Chat with files: Attach .js file and ask to analyze it** - Test Case
 * **Chat with files: Attach .md file and ask to analyze it** - Test Case HGPT-172
 * **Chat with files: Attach .rb file and ask to analyze it** - Test Case
 * **Chat with files: Attach .ts file and ask to analyze it** - Test Case
 * @author Sumit Agrawal
 */

import { test } from "../../../fixtures/base.fixture";
import { join, resolve } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;

const fileTestArray = [
  {
    extension: ".csv",
    filePath: resolve(__dirname, "../../../test-data/customer_information.csv"),
    code: "Read and analyze the data in the attached csv file",
    searchText: /name|age|email/i,
  },
  {
    extension: ".java",
    filePath: resolve(__dirname, "../../../test-data/TracesPageObject.java"),
    code: "Read and analyze the data in the attached .java file",
    searchText: /page object|Selenium|Java code/i,
  },
  {
    extension: ".py",
    filePath: resolve(__dirname, "../../../test-data/linked_list.py"),
    code: "Read and analyze the data in the attached .py file",
    searchText: /Linked List|python/i,
  },
  {
    extension: ".json",
    filePath: resolve(__dirname, "../../../test-data/user_details.json"),
    code: "Read and analyze the data in the attached .json file",
    searchText: /name|age|location|address|city/i,
  },
  {
    extension: ".docx",
    filePath: resolve(__dirname, "../../../test-data/Developing_a_Growth_Mindset.docx"),
    code: "Read and analyze the data in the attached .docx file",
    searchText: /growth mindset|seeking feedback|self-reflection/i,
  },
  {
    extension: ".cpp",
    filePath: resolve(__dirname, "../../../test-data/world.cpp"),
    code: "Read and analyze the data in the attached .cpp file",
    searchText: /Hello, World!|C\++|main/i,
  },
  {
    extension: ".zip",
    filePath: resolve(__dirname, "../../../test-data/htmlReport.zip"),
    code: "Read and analyze the data in the attached zip file",
    // LLM may describe the contents in many ways — accept any plausible mention
    // of the archive, the contained HTML report, or Playwright artefacts.
    searchText: /htmlReport|Playwright|Test Report|html|archive|zip|report/i,
  },
  {
    extension: ".html",
    filePath: resolve(__dirname, "../../../test-data/cal.html"),
    code: "extract and read the data from the attached .html file",
    searchText: /Calculator Application|web-based calculator|JavaScript|css|calculator/i,
  },
  {
    extension: ".jpg",
    filePath: resolve(__dirname, "../../../test-data/istockphoto.jpg"),
    code: "Read and describe the attached .jpg image",
    searchText: /sunset|mountain ranges|green forest/i,
  },
  {
    extension: ".php",
    filePath: resolve(__dirname, "../../../test-data/code.php"),
    code: "Read and extract the data in the attached php file",
    searchText: /MySQL database|servername|mysqli library/i,
  },
  {
    extension: ".xlsx",
    filePath: resolve(__dirname, "../../../test-data/AICOP_timebooking.xlsx"),
    code: "Read and analyze the data in the attached xlsx file",
    searchText: /Name|Daily work hour|employee/i,
  },
  {
    extension: ".pdf",
    filePath: resolve(__dirname, "../../../test-data/technology_impact.pdf"),
    code: "Read and extract the data from the attached PDF file",
    searchText: /impact of technology|Access to Information/i,
  },
  {
    extension: ".txt",
    filePath: resolve(__dirname, "../../../test-data/ReactJS.txt"),
    code: "extract and read the data from the attached .txt file",
    searchText: /react|JavaScript library|Facebook/i,
  },
  {
    extension: ".c",
    filePath: resolve(__dirname, "../../../test-data/helloWorld.c"),
    code: "extract and read the data from the attached .c file",
    searchText: /hello|world/i,
  },
  {
    extension: ".css",
    filePath: resolve(__dirname, "../../../test-data/technology_styles.css"),
    code: "extract and read the data from the attached .css file",
    searchText: /css|webpage|Arial|Headers/i,
  },
  {
    extension: ".js",
    filePath: resolve(__dirname, "../../../test-data/quickSort.js"),
    code: "extract and read the data from the attached .js ",
    searchText: /quick|sort/i,
  },
  {
    extension: ".gif",
    filePath: resolve(__dirname, "../../../test-data/anchor.gif"),
    code: "Read and describe the attached .gif image",
    searchText: /gif|nature/i,
  },
  {
    extension: ".png",
    filePath: resolve(__dirname, "../../../test-data/img.png"),
    code: "Read and describe the attached .png image",
    searchText: /flag of the United States|50 states|13 stripes|flag|uploaded image/i,
  },
  {
    extension: ".pptx",
    filePath: resolve(__dirname, "../../../test-data/Python_Data_Structures_Overview.pptx"),
    code: "extract and read the data from the attached .pptx file",
    searchText: /data structures in Python|Tuples|Lists/i,
  },
  {
    extension: ".md",
    filePath: resolve(__dirname, "../../../test-data/README.md"),
    code: "extract and read the data from the attached .md file",
    searchText: /TestNG|Java|RestAssured/i,
  },
  {
    extension: ".rb",
    filePath: resolve(__dirname, "../../../test-data/list.rb"),
    code: "extract and read the data from the attached .rb file",
    searchText: /list|adding|removing/i,
  },
  {
    extension: ".ts",
    filePath: resolve(__dirname, "../../../test-data/hello_world.ts"),
    code: "extract and read the data from the attached .ts file",
    searchText: /TypeScript|Hello, World|console/i,
  },
];
const individualFile = fileTestArray[0];
//TODO: Create new assistants before running the tests and delete them after all tests are done.
test.describe("Analyze attached file", { tag: ["@feature=Data", "@cnxchatRegression", "@fileUpload"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  fileTestArray.forEach((fileObj) => {
    assistants.forEach((assistant) => {
      test(
        `Chat with files ${fileObj.extension}: Analyze attached file ${assistant}`,
        { tag: ["@productionSmoke", "@IXHS-8950", "@IXHS-8950-06"], retries: 1 },
        async ({ chatWindow, assert }) => {
          console.log("Running test for:", assistant);
          await chatWindow.selectAssistantAndUploadFile(assistant, fileObj.filePath, fileObj.code);
          const actualText = await chatWindow.getAnyContentFromChatResponse(assistant);
          await assert.assertMatchesRegex(actualText, fileObj.searchText, `Search text doesn't match for ${assistant}`);
          // IXHS-8950-06 (U6): Uploaded file must be reachable under /mnt/data/ in the
          // Code Interpreter sandbox. Regression guard: response must not contain
          // FileNotFoundError, which would indicate the sandbox path was not materialized.
          await assert.assertFalse(
            /FileNotFoundError/i.test(actualText),
            `IXHS-8950-06: Response for ${assistant} must not contain FileNotFoundError for ${fileObj.extension}`
          );
          console.log(`✅ IXHS-8950-06: No FileNotFoundError for ${assistant} / ${fileObj.extension}`);
        }
      );
    });
  });

  assistants.forEach((assistant) => {
    test(
      `IXHS-2841: Chat with files ${individualFile.extension}: Upload 2 files and verify already uploaded message shows up ${assistant}`,
      { tag: ["@productionSmoke"], retries: 1 },
      async ({ chatWindow, assert }) => {
        console.log("Running test for:", assistant);
        await chatWindow.selectAssistantAndUploadFile(assistant, individualFile.filePath, individualFile.code);
        const actualText = await chatWindow.getAnyContentFromChatResponse(assistant);
        await assert.assertMatchesRegex(
          actualText,
          individualFile.searchText,
          `Search text doesn't match for ${assistant}`
        );
        //if the element is not visible test will fail
        await chatWindow.uploadFileOnChat(individualFile.filePath, "already");
      }
    );
  });
});
