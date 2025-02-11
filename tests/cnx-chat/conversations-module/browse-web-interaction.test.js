import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { join } from "path";
import { readFileSync } from "fs";
import { PageFactory } from "../../../components/pageFactory";

// Load the assistants from the JSON file
const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath));
const assistants = assistantsData.assistants;

test.describe("Browse website", { tag: ["@feature=conversations", "@cnxchatRegression"] }, () => {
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
    test(
      `Verify browse website is returning content for ${assistant}`,
      { tag: ["@cnxchatSmoke", "@productionSmoke"] },
      async () => {
        const searchText = /Wikipedia/i;
        const query = "https://www.wikipedia.org/";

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
      `BUG FIX: https://dev.azure.com/CNX-GENAI/CNXChatGPT/_workitems/edit/699 - Verify browse website is returning content using url with parameters ${assistant}`,
      { tag: ["@cnxchatSmoke"] },
      async () => {
        const searchText = /Walmart|Hammer|CAPTCHA/i;
        const query =
          "https://www.walmart.com/ip/Hyper-Tough-16-Ounce-Claw-Hammer-with-Fiberglass-Handle-2124V/312771942?classType=REGULAR&athbdg=L1200";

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
