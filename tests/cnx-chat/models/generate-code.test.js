//@ts-check
/**
 * @module Generate code
 *
 * This module tests the generate code using various assistants.
 * The test suite includes:
 * 1. **Setup**: Initializes a session and page components before each test.
 * 2. **Test Cases Covered**:
 * - **Validate data Structures and Algorithms**: - Test Case HGPT-409
 * **Ask the App to generate code in Python** - Test Case HGPT-295
 * **Ask the App to generate code in java** - Test Case HGPT-294
 * **Ask the app to generate code that integrates with DB** - test Case HGPT-296
 * **Ask the app to generate comments and documentation ** - Test Case HGPT-297
 * **Give the app a function ask as to refactor it** - Test Case HGPT-349
 * **Translate code to different programming languages** - Test Case HGPT-410
 * **Validate the app is capable of generating unit tests** - Test Case HGPT-411
 * @author Sumit Agrawal
 */

import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { join } from "path";
import { readFileSync } from "fs";
import { PageFactory } from "../../../components/pageFactory";

const assistantsFilePath = join(
  __dirname,
  "../../../test-data/assistants.json"
);

const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;

test.describe("Generate Code @regression", () => {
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

  assistants.forEach((assistant) => {
    test(`Validate data Structures and Algorithms ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText = `binarySearch`;
      const code = "implement a binary search algorithm in JavaScript.";
      await chatWindow.verifyChatResponse(
        assistant,
        code,
        searchText,
        (actualContent, searchText) =>
          assert.assertTrue(
            actualContent.includes(searchText),
            `Search text doesn't match for ${assistant}`
          )
      );
    });
  });

  assistants.forEach((assistant) => {
    test(`Ask the App to generate code in Python ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText = /if number % 2 == 0:|if num % 2 == 0:/i;
      const code =
        "write a Python function that checks if a number is even or odd";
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
    test(`Ask the App to generate code in java ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText =
        /if \(number % 2 == 0\)|if \(num % 2 == 0\)|public static void main\(String\[\] args\)/i;
      const code =
        "write a Java function that checks if a number is even or odd.";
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
    test(`Ask the app to generate code that integrates with DB ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText = /mysql.createConnection/i;
      const code =
        "Write a piece of javascript code that integrates with a MySQL database to fetch and display user information.";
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
    test(`Ask the app to generate comments and documentation ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText =
        /Adds two numbers|This function takes two numerical inputs and returns their sum.|add two numerical values/i;
      const code = `Generate comments and documentation for the following Python function:
def add(a, b):
return a + b`;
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
    test(`Give the app a function ask as to refactor it ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText = /sum\(numbers\) | len\(numbers\)|total \/ count/i;
      const code = `def calc_average(numbers):
total = 0
count = 0
for num in numbers:
total += num
count += 1
return total / count if count != 0 else 0
Refactor above code`;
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
    test(`Validate the app is capable of generating unit tests ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText = /import unittest/i;
      const code =
        "write unit tests for the following Python function: def add(a, b): return a + b";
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
    test(`Translate code to different programming languages ${assistant}`, async () => {
      console.log("Running test for:", assistant);
      const searchText =
        /public static double Multiply|public int Multiply|public static int Multiply|public double Multiply/i;
      const code =
        "Translate this Python function into C# : def multiply(x, y): return x * y";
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
