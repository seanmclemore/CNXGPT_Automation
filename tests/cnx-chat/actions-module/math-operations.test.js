/**
 * @module MathOperations
 *
 * This module tests the mathmatic functionalities of the application using various assistants.
 *
 * The test suite includes:
 *
 * 1. **Setup**: Initializes a session and page components before each test.
 *
 * 2. **Test Cases Covered**:
 *    - **Complex operations**: Evaluate complex mathematical expressions involving multiple operations Math operations:  - Test Case 226
 *    - **Negative numbers.**:  Multiply two negative numbers. - Test Case 224
 *    - **Division by zero**: Checks if it's caplable of performing this kind of operations. - Test Case 223
 *    - **Multiply two positive integers**: Checks if it's caplable of performing this kind of operations. - Test Case 221
 *    - Test Case 219, 220, 222 and 225 are coverd by the previous scenarios
 *
 * @author Sean Mclemore
 */

import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { join } from "path";
import { readFileSync } from "fs";
import { PageFactory } from "../../../components/pageFactory";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");

const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe("Math operations @cnxchatRegression", () => {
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
    test(`TC-226 - Complex math expressions - ${assistant}`, { tag: ["@feature=conversations"] }, async () => {
      const searchText = /-12.0|-12|Evaluate/i;
      const code = "Evaluate the following expression: Input: (3 + 5) * (2 - 8) / 4";
      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(
          actualContent,
          searchText,
          `The text does not match. search text: ${searchText} 'and content:${actualContent}`
        )
      );
    });
  });

  assistants.forEach((assistant) => {
    test(
      `TC-224-Math operations:  Multiply two negative numbers. ${assistant}`,
      { tag: ["@feature=conversations"] },
      async () => {
        const searchText = /12.0|12/i;
        const code = "Input: -3 * (-4)";

        await chatWindow.verifyChatResponseByText(assistant, code, searchText, (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `The text does not match. search text: ${searchText} 'and content:${actualContent}`
          )
        );
      }
    );
  });

  assistants.forEach((assistant) => {
    test(`TC-223-Math operations: Division va zero ${assistant}`, { tag: ["@feature=conversations"] }, async () => {
      const searchText = /ZeroDivisionError|Division by zero|undefined|PROBLEM/i;
      const code = "Input: 10 / 0";

      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(
          actualContent,
          searchText,
          `The text does not match. search text: ${searchText} 'and content:${actualContent}`
        )
      );
    });
  });

  assistants.forEach((assistant) => {
    test(
      `TC-221-Math operations: Multiply two positive integers ${assistant}`,
      { tag: ["@feature=conversations"] },
      async () => {
        const searchText = /42|42./i;
        const code = "Input: 6 * 7";

        await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `The text does not match. search text: ${searchText} 'and content:${actualContent}`
          )
        );
      }
    );
  });
});
