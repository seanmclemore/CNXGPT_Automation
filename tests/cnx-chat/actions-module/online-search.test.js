/**
 * @module RunCode
 *
 * This module tests the online search functionalities of the application using various assistants.
 *
 * The test suite includes:
 *
 * 1. **Setup**: Initializes a session and page components before each test.
 *
 * 2. **Test Cases Covered**:
 *    -**Search: simple query - Weather**: - Test Case 175
 *    -**Search: ask for the current time**  - Test Case 176
 *    -**Search: Get info about stock market**  - Test Case 177
 *    -**Search: Get info about stock market**  - Test Case 178
 *    -**Search: Exact Phrase Search**  - Test Case 179
 *    -**Search: Search:  Handling Edge Cases - Ambiguous Query**  - Test Case 182
 *    -**Search: Search:  Handling Edge Cases - Ambiguous Query**  - Test Case 183
 *    -**Test case 181 already covered by previous scenarios**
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

test.describe("Online search @cnxchatRegression", () => {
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
    test(`TC-175 -Search: simple query - Weather ${assistant}`, { tag: ["@feature=conversations"] }, async () => {
      const query = "Today's weather forecast in San Diego, California " + new Date().toLocaleDateString();
      const searchText = /°F|cloudy|weather|mild/i;

      await chatWindow.verifyChatResponse(assistant, query, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(
          actualContent,
          searchText,
          `The text does not match. search text: ${searchText} 'and content:${actualContent}`
        )
      );
    });
  });
  assistants.forEach((assistant) => {
    test(`TC-176 -Search: ask for the current time ${assistant}`, { tag: ["@feature=conversations"] }, async () => {
      const query = "local time in florida";
      const searchText = /°World Time|Current Local|ET|EST|timeanddate/i;

      await chatWindow.verifyChatResponse(assistant, query, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(
          actualContent,
          searchText,
          `The text does not match. search text: ${searchText} 'and content:${actualContent}`
        )
      );
    });
  });

  assistants.forEach((assistant) => {
    test(`TC-177 - Search: Get info about stock market ${assistant}`, { tag: ["@feature=conversations"] }, async () => {
      const query =
        'current stock price of Apple Inc." and confirm the result includes accurate and up-to-date stock information.';
      const searchText = /$|%/i;

      await chatWindow.verifyChatResponse(assistant, query, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(
          actualContent,
          searchText,
          `The text does not match. search text: ${searchText} 'and content:${actualContent}`
        )
      );
    });
  });

  assistants.forEach((assistant) => {
    test(`TC-178 - Search: Get info about stock market ${assistant}`, { tag: ["@feature=conversations"] }, async () => {
      const query =
        'current stock price of Apple Inc." and confirm the result includes accurate and up-to-date stock information.';
      const searchText = /$|%/i;

      await chatWindow.verifyChatResponse(assistant, query, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(
          actualContent,
          searchText,
          `The text does not match. search text: ${searchText} 'and content:${actualContent}`
        )
      );
    });
  });

  assistants.forEach((assistant) => {
    test(`TC-179 - Search: Exact Phrase Search ${assistant}`, { tag: ["@feature=conversations"] }, async () => {
      const query =
        '"AI in healthcare AND ethics" and ensure results include information related to both AI in healthcare and ethics."';
      const searchText = /Ethics|ethical|Artificial Intelligence/i;

      await chatWindow.verifyChatResponse(assistant, query, searchText, (actualContent, searchText) =>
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
      `TC-182 -Search:  Handling Edge Cases - Ambiguous Query ${assistant}`,
      { tag: ["@feature=conversations"] },
      async () => {
        const query = "apple";
        const searchText = /clarify|Clarification|specify|refer|sorry|Neutral|context/i;

        await chatWindow.verifyChatResponse(assistant, query, searchText, (actualContent, searchText) =>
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
    test(
      `TC-183 -Search:  Handling Edge Cases - Ambiguous Query ${assistant}`,
      { tag: ["@feature=conversations"] },
      async () => {
        const query = '"technoloy news"';
        const searchText = /technology/i;

        await chatWindow.verifyChatResponse(assistant, query, searchText, (actualContent, searchText) =>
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
    test(
      `BUG FIX-698 -Search:  Concentrix products and services offerings ${assistant}`,
      { tag: ["@feature=conversations"] },
      async () => {
        const query =
          "Looking at point 1 can you provide a summary market analysis for UK, France,Germany, Spain and Italy. Market in this context means the market for concentrix’s products and services. Use the web to understand Concentrix offerings in more detail before creating a summary for each market";
        const searchText = /United Kingdom|France|Germany|Spain/i;

        await chatWindow.verifyChatResponse(assistant, query, searchText, (actualContent, searchText) =>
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
