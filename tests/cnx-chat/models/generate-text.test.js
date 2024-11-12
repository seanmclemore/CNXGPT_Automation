//@ts-check

/**
 * @module Generate data
 *
 * This module tests the generate text using various assistants.
 * The test suite includes:
 * 1. **Setup**: Initializes a session and page components before each test.
 * 2. **Test Cases Covered**:
 * **Generate text based on a conversation**: - Test Case HGPT-345
 * **Generate text based on any topic** - Test Case HGPT-346
 * * **Summarize text** - test Case HGPT-398
 * **Question Answering** - Test Case HGPT-372
 * **Text Completion - Type an unfinished sentence** - Test Case HGPT-402
 * **** - Test Case HGPT-
 * @author Sumit Agrawal
 */

const { test } = require("@playwright/test");
const { Assertions } = require("../../../utils/assertions");
const path = require("path");
const fs = require("fs");
const { PageFactory } = require("../../../components/pageFactory");

const assistantsFilePath = path.join(
  __dirname,
  "../../../test-data/assistants.json"
);

const assistantsData = JSON.parse(
  fs.readFileSync(assistantsFilePath).toString()
);
const assistants = assistantsData.assistants;

test.describe("Generate text @regression", () => {
  let loginPage;
  let assert;
  let chatWindow;
  let page;
  let factory;
  let prompt;
  let header;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    factory = new PageFactory(page);
    loginPage = factory.createComponent("login");
    chatWindow = factory.createComponent("chatWindow");
    prompt = factory.createComponent("prompt");
    header = factory.createComponent("header");
    assert = new Assertions(page);
    // @ts-ignore
    await loginPage.navigateToLogin();
    // @ts-ignore
    await loginPage.tryClickSignInButton();
  });

  test.afterEach(async () => {
    await page.close();
  });

  assistants.forEach((assistant) => {
    test(`Generate text based on a conversation ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText = /28 states/i;
      const code = "How many states are there in India";
      await chatWindow.verifyChatResponse(
        assistant,
        code,
        searchText,
        (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `Search text doesn't match for ${assistant}`
          )
      );
    });
  });

  assistants.forEach((assistant) => {
    test(`Generate text based on any topic ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText = /macos|User Interface/i;
      const code = "Explain macOS operating system and its features";
      await chatWindow.verifyChatResponse(
        assistant,
        code,
        searchText,
        (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `Search text doesn't match for ${assistant}`
          )
      );
    });
  });

  assistants.forEach((assistant) => {
    test(`Summarize text ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const filePath = path.resolve(
        __dirname,
        "../../../test-data/ReactJS.txt"
      );
      const code = "summarize text from attached file in 100 words";
      console.log(filePath);
      const searchText = /JavaScript library|React|facebook/i;
      await header.selectAssistant(assistant);
      await chatWindow.uploadFileOnChat(filePath);
      await page.waitForTimeout(3000);
      await prompt.enterTextInTextarea(code);
      await page.waitForTimeout(10000);
      const actualText = await chatWindow.getAnyContentFromChatResponse(
        assistant,
        searchText
      );
      assert.assertMatchesRegex(
        actualText,
        searchText,
        `Search text doesn't match for ${assistant}`
      );
    });
  });

  assistants.forEach((assistant) => {
    test(`Question Answering ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText = /Homebrew|brew install node|Open Terminal/i;
      const code = "how to install nodejs in macbook air m2 laptop";
      await chatWindow.verifyChatResponse(
        assistant,
        code,
        searchText,
        (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `Search text doesn't match for ${assistant}`
          )
      );
    });
  });

  assistants.forEach((assistant) => {
    test(`Text Completion - Type an unfinished sentence ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText =
        /in a land far away|where everyone lived in harmony|village|sorry/i;
      const code =
        'complete this sentence "Once upon a time, in a land far away, there was a village where"';
      await chatWindow.verifyChatResponse(
        assistant,
        code,
        searchText,
        (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `Search text doesn't match for ${assistant}`
          )
      );
    });
  });
});
