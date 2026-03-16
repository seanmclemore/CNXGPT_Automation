/**
 * @module Assistant Tools Interaction
 *
 * IXHS-1323: Tools - Verify that the user is able to browse website for the
 *            assistant with browse website option.
 * IXHS-1324: Tools - Verify that the user is able to perform math calculation
 *            for the assistant with calculate math option.
 *
 * These tests verify that assistant tool capabilities (browse website and
 * calculate math) are functional when enabled on an assistant.
 */
import { test } from "../../../fixtures/base.fixture";
import { join } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe("Assistant Tools Interaction", { tag: ["@feature=assistants", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });

  // --- IXHS-1323: Browse Website Tool ---
  assistants.forEach((assistant) => {
    test(
      `IXHS-1323: Verify browse website tool works for assistant - ${assistant}`,
      { tag: ["@cnxchatSmoke", "@productionSmoke"] },
      async ({ chatWindow, assert }) => {
        const searchText = /Wikipedia/i;
        const query = "https://www.wikipedia.org/";

        await chatWindow.verifyChatResponse(assistant, query, searchText, (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `Browse website did not return expected content. Expected: ${searchText}, Got: ${actualContent}`
          )
        );
      }
    );
  });

  // --- IXHS-1324: Calculate Math Tool ---
  assistants.forEach((assistant) => {
    test(
      `IXHS-1324: Verify math calculation tool works for assistant - ${assistant}`,
      { tag: ["@cnxchatSmoke"] },
      async ({ chatWindow, assert }) => {
        const searchText = /42|42\.|forty.two/i;
        const query = "Calculate: 6 * 7";

        await chatWindow.verifyChatResponse(assistant, query, searchText, (actualContent, searchText) =>
          assert.assertMatchesRegex(
            actualContent,
            searchText,
            `Math calculation did not return expected result. Expected: ${searchText}, Got: ${actualContent}`
          )
        );
      }
    );
  });
});
