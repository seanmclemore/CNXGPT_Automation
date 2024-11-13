//@ts-check
/**
 * @module Data - Chat with Files
 *
 * This module tests the generate code using various assistants.
 * The test suite includes:
 * 1. **Setup**: Initializes a session and page components before each test.
 * 2. **Test Cases Covered**:
 * **Chat with files: Attach .csv file and ask to analyze it**: - Test Case
 * **Chat with files: Attach .py file and ask to analyze it** - Test Case HGPT-344
 * **Chat with files: Attach .docx file and ask to analyze it** - Test Case
 * **Chat with files: Attach .html file and ask to analyze it** - test Case
 * **Chat with files: Attach image file and ask to analyze it** - Test Case
 * **Chat with files: Attach .java file and ask to analyze it** - Test Case
 * **Chat with files: Attach .json file and ask to analyze it** - Test Case
 * **Chat with files: Attach .pdf file and ask to analyze it ** - Test Case
 * **Chat with files: Attach .xlsx file and ask to analyze it** - Test Case
 * **Chat with files: Attach .xml file and ask to analyze it** - Test Case
 * **Chat with files: Attach .zip file and ask to analyze it** - Test Case
 * @author Sumit Agrawal
 */

import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { join, resolve } from "path";
import { readFileSync } from "fs";
import { PageFactory } from "../../../components/pageFactory";

const assistantsFilePath = join(
  __dirname,
  "../../../test-data/assistants.json"
);

const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;

const fileTestArray = [
  {
    extension: ".csv",
    filePath: resolve(__dirname, "../../../test-data/customer_information.csv"),
    code: "Read and analyse the data in the attached csv file",
    searchText: /name|age|email/i,
  },
  {
    extension: ".java",
    filePath: resolve(__dirname, "../../../test-data/TracesPageObject.java"),
    code: "Read and analyse the data in the attached .java file",
    searchText: /page object|Selenium|Java code/i,
  },
  {
    extension: ".py",
    filePath: resolve(__dirname, "../../../test-data/linked_list.py"),
    code: "Read and analyse the data in the attached .py file",
    searchText: /Linked List|python/i,
  },
  {
    extension: ".json",
    filePath: resolve(__dirname, "../../../test-data/user_details.json"),
    code: "Read and analyse the data in the attached .json file",
    searchText: /name|age|location|address|city/i,
  },
  {
    extension: ".docx",
    filePath: resolve(
      __dirname,
      "../../../test-data/Developing_a_Growth_Mindset.docx"
    ),
    code: "Read and analyse the data in the attached .docx file",
    searchText: /growth mindset|seeking feedback|self-reflection/i,
  },
  {
    extension: ".cpp",
    filePath: resolve(__dirname, "../../../test-data/world.cpp"),
    code: "Read and analyse the data in the attached .cpp file",
    searchText: /Hello, World!|C\++|main/i,
  },
  {
    extension: ".zip",
    filePath: resolve(__dirname, "../../../test-data/htmlReport.zip"),
    code: "Read and analyse the data in the attached zip file",
    searchText: /htmlReport|Playwright Test Report/i,
  },
  {
    extension: ".html",
    filePath: resolve(__dirname, "../../../test-data/cal.html"),
    code: "extract and read the data from the attached .html file",
    searchText: /Calculator Application|JavaScript|css/i,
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
    code: "Read and analyse the data in the attached xlsx file",
    searchText: /Name|Daily work hour|employee/i,
  },
  {
    extension: ".pdf",
    filePath: resolve(__dirname, "../../../test-data/technology_impact.pdf"),
    code: "Read and extract the data from the attached PDF file",
    searchText: /impact of technology|Access to Information/i,
  },
  //bug raised HGPT-576
  {
    extension: ".xml",
    filePath: resolve(__dirname, "../../../test-data/cucumber.xml"),
    code: "extract and read the data from the attached .xml file",
    searchText: /cucumber|tests|testcase/i,
  },
];

test.describe("Data @regression", () => {
  let loginPage;
  let assert;
  let chatWindow;
  let page;
  let factory;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    factory = new PageFactory(page);
    loginPage = factory.createComponent("login");
    chatWindow = factory.createComponent("chatWindow");
    assert = new Assertions(page);
    // @ts-ignore
    await loginPage.navigateToLogin();
    // @ts-ignore
    await loginPage.tryClickSignInButton();
  });

  test.afterEach(async () => {
    await page.close();
  });

  fileTestArray.forEach((fileObj) => {
    assistants.forEach((assistant) => {
      test(`Chat with files ${fileObj.extension}: Attach ${fileObj.extension} file and ask to analyze it ${assistant}`, async () => {
        console.log("Running test for:", assistant);
        await chatWindow.selectAssistantAndUploadFile(
          assistant,
          fileObj.filePath,
          fileObj.code
        );
        const actualText =
          await chatWindow.getAnyContentFromChatResponse(assistant);
        assert.assertMatchesRegex(
          actualText,
          fileObj.searchText,
          `Search text doesn't match for ${assistant}`
        );
      });
    });
  });
});
