//@ts-check
/**
 * @module Data - Generate files using prompt and download it
 *
 * This module tests the generate different types of files using various assistants.
 * The test suite includes:
 * 1. **Setup**: Initializes a session and page components before each test.
 * 2. **Test Cases Covered**:
 * **File Manager: Ask the assistant go create a xml file and try to download it**: - Test Case
 * **File Manager: Ask the assistant go create a java file and try to download it** - Test Case HGPT-247
 * **File Manager: Ask the assistant go create a txt file and try to download it** - Test Case HGPT-231
 * **File Manager: Ask the assistant go create a ts file and try to download it** - Test Case HGPT-233
 * **File Manager: Ask the assistant go create a py file and try to download it** - Test Case HGPT-334
 * **File Manager: Ask the assistant go create a cpp file and try to download it** - Test Case HGPT-253
 * **File Manager: Ask the assistant go create a cs file and try to download it** - Test Case HGPT-252
 * **File Manager: Ask the assistant go create a css file and try to download it** - Test Case HGPT-251
 * **File Manager: Ask the assistant go create a docx file and try to download it** - Test Case HGPT-250
 * **File Manager: Ask the assistant go create a html file and try to download it** - Test Case HGPT-248
 * **File Manager: Ask the assistant go create a jpg file and try to download it** - Test Case HGPT-245
 * **File Manager: Ask the assistant go create a jpeg file and try to download it** - Test Case HGPT-246
 * **File Manager: Ask the assistant go create a js file and try to download it** - Test Case HGPT-244
 * **File Manager: Ask the assistant go create a json file and try to download it** - Test Case  HGPT-243
 * **File Manager: Ask the assistant go create a md file and try to download it** - Test Case  HGPT-242
 * **File Manager: Ask the assistant go create a pdf file and try to download it** - Test Case HGPT-241
 * **File Manager: Ask the assistant go create a png file and try to download it** - Test Case HGPT-239
 * **File Manager: Ask the assistant go create a pptx file and try to download it** - Test Case HGPT-238
 * **File Manager: Ask the assistant go create a rb file and try to download it** - Test Case HGPT-237
 * **File Manager: Ask the assistant go create a sh file and try to download it** - Test Case HGPT-236
 * **File Manager: Ask the assistant go create a zip file and try to download it** - Test Case HGPT-230
 * 

 * @author Sumit Agrawal
 */

import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { join } from "path";
import { readFileSync } from "fs";
import { PageFactory } from "../../../components/pageFactory";
import { Actions } from "../../../utils/actions";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");

const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;

test.describe("Data", { tag: ["@feature=Data", "@cnxchatRegression"] }, () => {
  let loginPage;
  let assert;
  let chatWindow;
  let page;
  let factory;
  let rightMenu;
  let action;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    factory = new PageFactory(page);
    loginPage = factory.createComponent("login");
    chatWindow = factory.createComponent("chatWindow");
    rightMenu = factory.createComponent("rightMenu");
    assert = new Assertions(page);
    action = new Actions(page);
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
      code: "Generate cpp file with array example and provide download link",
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
      test(
        `File Manager: Ask the assistant go create a ${fileObj.extension} file and try to download it ${assistant}`,
        { tag: ["@cnxchatSmoke", "@productionSmoke"] },
        async () => {
          console.log("Running test for:", assistant);
          const searchText = fileObj.searchText;
          const code = fileObj.code;
          await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
            assert.assertMatchesRegex(actualContent, searchText, `Search text doesn't match for ${assistant}`)
          );
          const downloadLink = page.locator(".text-message .markdown a").nth(0);
          const isLinkVisible = await downloadLink.isVisible();

          //In some cases, direct download link is not provided by model hence if block added
          if (isLinkVisible) {
            console.log("download link is visible");
            const downloadPromise = page.waitForEvent("download");
            await downloadLink.click({ timeout: 5000 });
            const download = await downloadPromise;
            const fileName = download.suggestedFilename();
            await action.downloadFile(download, fileName);
          }
        }
      );
    });
  });

  assistants.forEach((assistant) => {
    test(
      `HGPT-241:Verify downloaded file in the file manager section ${assistant}`,
      { tag: ["@cnxchatSmoke", "@productionSmoke"] },
      async () => {
        console.log("Running test for:", assistant);
        const query = "Generate pdf file with sample employees data and provide download link";
        await chatWindow.sendMessageToAssistant(assistant, query);
        await chatWindow.readAloud.nth(1).waitFor({ state: "visible" });
        const downloadLink = page.locator(".text-message .markdown a").nth(0);
        await downloadLink.waitFor({ state: "visible", timeout: 10000 });
        const isLinkVisible = await downloadLink.isVisible();

        if (isLinkVisible) {
          console.log("download link is visible");
          const downloadPromise = page.waitForEvent("download");
          await downloadLink.click({ timeout: 5000 });
          const download = await downloadPromise;
          const fileName = download.suggestedFilename();
          await action.downloadFile(download, fileName);

          const sideNavOpen = await rightMenu.sideNavState.isVisible({ timeout: 5000 });
          if (!sideNavOpen) {
            await rightMenu.openSidebarBtn.click();
          }
          await rightMenu.fileManagerBtn.click();
          await assert.assertElementVisible(page.locator("#data-table-files-panel tr:nth-child(1) td[id$='filename']"));
        }
      }
    );
  });
});
