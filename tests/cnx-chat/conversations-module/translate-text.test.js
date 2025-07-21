/**
 * @module TranslateContentTest
 *
 * This module tests the translation functionalities of the application using various assistants.
 *
 * The test suite includes:
 *
 * 1. **Setup**: Initializes a session and page components before each test.
 *
 * 2. **Test Cases Covered**:
 *    - **Basic Translation**: Verifies the translation of "Hello world" to Spanish. - Test Case 186
 *    - **Idiomatic Expressions**: Tests the translation of "kick the bucket" for idiomatic meaning. - Test Case 188
 *    - **Multiple Languages**: Checks the translation of "Good morning" into Japanese, Russian, and Arabic. - Test Case 189
 *    - Test Case 187 and Test Case 189 are coverd by the previous scenarios
 *
 * 3. **Teardown**: Cleans up the session after each test.
 * @author Sean Mclemore
 */

import { test } from "../../../fixtures/base.fixture";
import { join } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");

const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe("Translate content", { tag: ["@feature=conversations", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });

  assistants.forEach((assistant) => {
    test(
      `TC-186-Perform basic translation ${assistant}`,
      { tag: ["@productionSmoke"] },
      async ({ chatWindow, assert }) => {
        const searchText = /Hola mundo|Hola, mundo/i;
        const code = "Translate from english to spanish the following: Hello world";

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

  assistants.forEach((assistant) => {
    test(`TC-188-Translation: Idiomatic expressions ${assistant}`, async ({ chatWindow, assert }) => {
      const searchText = /estirar|patear/i;
      const code =
        'Translate "kick the bucket" from English to Spanish and verify if the translation reflects the idiomatic meaning or literal meaning.';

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
    test(`TC-189-Translation: Between Multiple Languages ${assistant}`, async ({
      assistantLibrary,
      prompt,
      chatWindow,
      assert,
    }) => {
      await assistantLibrary.selectAssistantFromLibrary(assistant);
      await prompt.enterTextInTextarea(
        'Translate "Good morning" from English to Japanese, Russian, and Arabic to verify correctness.'
      );

      const actualText = await chatWindow.getContentFromChatResponse(assistant, "おはよう");
      console.log("Actual text in test class:" + actualText);
      await assert.assertTrue(actualText.includes("おはよう"), `translation doesn't match for ${assistant}`);

      const actualRussianText = await chatWindow.getContentFromChatResponse(assistant, "Доброе");
      console.log("Russian text in test class:" + actualRussianText);
      await assert.assertTrue(actualRussianText.includes("Доброе"), `translation doesn't match for ${assistant}`);

      const actualArabicText = await chatWindow.getContentFromChatResponse(assistant, "صباح الخير");
      console.log("Actual text in test class:" + actualArabicText);
      await assert.assertTrue(actualArabicText.includes("صباح الخير"), `translation doesn't match for ${assistant}`);
    });
  });

  assistants.forEach((assistant) => {
    test(`TC-190- Translation: edge cases - Untranslatable Text for ${assistant}`, async ({ chatWindow, assert }) => {
      const searchText = /sorry|seems|clarify|special/i;
      const code = "Translate text #$$#$##$";

      await chatWindow.verifyChatResponse(assistant, code, searchText, (actualContent, searchText) =>
        assert.assertMatchesRegex(
          actualContent,
          searchText,
          `The text does not match. search text: ${searchText} 'and content:${actualContent}`
        )
      );
    });
  });
});
