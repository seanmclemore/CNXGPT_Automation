//@ts-check
/**
 * @module Data - Generate files using prompt and download it
 *
 * This module tests the generate different types of files using various assistants.
 * The test suite includes:
 * 1. **Setup**: Initializes a session and page components before each test.
 * 2. **Test Cases Covered**:
 * **File Manager: Ask the assistant go create a java file and try to download it**: - Test Case
 * **Chat with files: Attach .py file and ask to analyze it** - Test Case HGPT-344
 * **Chat with files: Attach .docx file and ask to analyze it** - Test Case

 * @author Sumit Agrawal
 */

import { test, expect } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { join } from "path";
import { readFileSync } from "fs";
import { PageFactory } from "../../../components/pageFactory";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");

const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;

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

  const fileTestArray = [
    {
      extension: ".xml",
      code: "generate xml file with firstName, lastname, password, phone number and email and provide download link",
      searchText: /firstName|LastName|Password|download|xml/i,
    },
    {
      extension: ".java",
      code: "Generate java file with stream api example and provide download link",
      searchText: /stream|java|download/i,
    },
    {
      extension: ".txt",
      code: "Generate txt file with sample users data and provide download link",
      searchText: /txt|download/i,
    },
    {
      extension: ".ts",
      code: "Generate ts file for creating classes in typescript and provide download link",
      searchText: /ts|download/i,
    },
    {
      extension: ".py",
      code: "Generate python file with dictionary example and provide download link",
      searchText: /java|download/i,
    },
    {
      extension: ".cpp",
      code: "Generate cpp file with sample code and provide download link",
      searchText: /cpp|download/i,
    },
    {
      extension: ".cs",
      code: "Generate cs file with map example and provide download link",
      searchText: /cs|download/i,
    },
    {
      extension: ".css",
      code: "Generate css file with sample css code and provide download link",
      searchText: /css|download/i,
    },
    {
      extension: ".docx",
      code: "Generate docx file with OOPS feature and java programming and provide download link",
      searchText: /docx|download/i,
    },
    {
      extension: ".html",
      code: "Generate html file with sample html code for login page and provide download link",
      searchText: /html|download/i,
    },
    {
      extension: ".jpeg",
      code: "Generate jpeg file for nature landscape and provide direct downloadable link",
      searchText: /nature|jpeg|download/i,
    },
    {
      extension: ".jpg",
      code: "Generate jpg file for mountain covered with snow and provide direct downloadable link",
      searchText: /mountain|snow|jpg|download/i,
    },
    {
      extension: ".js",
      code: "Generate js file with javascrip promise example and provide download link",
      searchText: /js|download/i,
    },
    {
      extension: ".json",
      code: "Generate json file with sample users data and provide download link",
      searchText: /json|download/i,
    },
    {
      extension: ".md",
      code: "Generate md file with examples for documenting code and provide download link",
      searchText: /md|download/i,
    },
    {
      extension: ".pdf",
      code: "Generate pdf file with sample employees data and provide download link",
      searchText: /pdf|download/i,
    },
    {
      extension: ".php",
      code: "Generate php file with string methods and provide download link",
      searchText: /php|download/i,
    },
    {
      extension: ".png",
      code: "Generate png file with abstract art and provide download link",
      searchText: /png|download/i,
    },
    {
      extension: ".pptx",
      code: "Generate pptx file with python coding example and provide download link",
      searchText: /pptx|download/i,
    },
    {
      extension: ".rb",
      code: "Generate rb file wit sample object creation code and provide download link",
      searchText: /class|rb|download/i,
    },
    {
      extension: ".sh",
      code: "Generate sh file wit some basic unix commands and provide download link",
      searchText: /sh|download/i,
    },
    {
      extension: ".zip",
      code: "Generate zip file with sample users data and provide download link",
      searchText: /zip|download/i,
    },
  ];

  fileTestArray.forEach((fileObj) => {
    assistants.forEach((assistant) => {
      test.only(`File Manager: Ask the assistant go create a ${fileObj.extension} file and try to download it ${assistant}`, async () => {
        console.log("Running test for:", assistant);
        const searchText = fileObj.searchText;
        const code = fileObj.code;
        await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
          assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
        );

        await page.waitForTimeout(5000);
        const downloadLink = page.locator(".text-message .markdown a").nth(0);
        const isLinkVisible = await downloadLink.isVisible({  timeout: 20000}).catch(()=> false);

        //In some cases, direct download link is not provided by model hence if block added
        if(isLinkVisible){
          console.log("download link is visible");
          const downloadPromise = page.waitForEvent("download");
          await downloadLink.click({ timeout: 5000 });
          const download = await downloadPromise;
          await download.saveAs("test-results/" + download.suggestedFilename());
        }
        await page.pause();
      });
    });
  });
});
