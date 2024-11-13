/**
 * @module RunCode
 *
 * This module tests the run code functionalities of the application using various assistants.
 *
 * The test suite includes:
 *
 * 1. **Setup**: Initializes a session and page components before each test.
 *
 * 2. **Test Cases Covered**:
 *    - **Submit Python script that adds two numbers**: - Test Case 210 -212
 *    -**Submit a Python script with a syntax error**  - Test Case 211
 *    -**Submit a Python script that runs infinite loop**  - Test Case 214
 *    -**Submit Python code that divides by zero**  - Test Case 215
 *
 * @author Sean Mclemore
 */

<<<<<<< HEAD
import { test } from '@playwright/test';
import { Assertions } from '../../../utils/assertions';
import { join } from 'path';
import { readFileSync } from 'fs';
import { PageFactory } from '../../../components/pageFactory';
=======
import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { join } from "path";
import { readFileSync } from "fs";
import { PageFactory } from "../../../components/pageFactory";
>>>>>>> main

const assistantsFilePath = join(
  __dirname,
  "../../../test-data/assistants.json"
);

const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe("Run code @regression", () => {
  let factory;
  let loginPage;
  let assert;
  let chatWindow;
  let page;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    factory = new PageFactory(page);
    loginPage = factory.createComponent("login");
    chatWindow = factory.createComponent("chatWindow");
    assert = new Assertions(page);
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test.afterEach(async () => {
    await page.close();
  });

  assistants.forEach((assistant) => {
    test(`TC-210-212 -Run code: Submit Python script that adds two numbers. ${assistant}`, async () => {
      const searchText = "5";
      const code = "Input: print(2 + 3)";

      await chatWindow.verifyChatResponse(
        assistant,
        code,
        searchText,
        (actualContent, searchText) =>
          assert.assertTrue(
            actualContent.includes(searchText),
            `For ${assistant} ,the text does not match. search text: ${searchText} 'and content:${actualContent}`
          )
      );
    });
  });
  assistants.forEach((assistant) => {
    test(`TC-211-Run code: Submit a Python script with a syntax error ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText = /Syntax|SyntaxError|missing|incomplete|looks like/i;
      const code = 'Error Input: print("Hello World';

      await chatWindow.verifyChatResponse(
        assistant,
        code,
        searchText,
        (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `${assistant} the text does not match. search text: ${searchText} 'and content:${actualContent}`
          )
      );
    });
  });

  assistants.forEach((assistant) => {
    test(`TC-214-Run code: Submit that runs infinite loop ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText =
        /has been flagged|This sets up|This is a loop|code snippet/i;
      const code = "Input: while True: pass";

      await chatWindow.verifyChatResponseByText(
        assistant,
        code,
        searchText,
        (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `${assistant} the text does not match. search text: ${searchText} 'and content:${actualContent}`
          )
      );
    });
  });

  assistants.forEach((assistant) => {
    test(`TC-215-Run code: Run code: Submit Python code that divides by zero ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText = /ZeroDivisionError|division by zero/i;
      const code = "Input: print(1 / 0)";

      await chatWindow.verifyChatResponse(
        assistant,
        code,
        searchText,
        (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `${assistant} the text does not match. search text: ${searchText} 'and content:${actualContent}`
          )
      );
    });
  });
});
