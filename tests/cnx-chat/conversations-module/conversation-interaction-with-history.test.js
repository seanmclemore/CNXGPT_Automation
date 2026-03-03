import { test } from "../../../fixtures/base.fixture";
import { join } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath, "utf8"));
const assistants = assistantsData.assistants || [];

test.describe(
  "Conversation Interaction Tests (use existing conversation instead of selecting assistant)",
  { tag: ["@feature=conversations", "@cnxchatRegression"] },
  () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
    });

    // Interaction test: for each assistant, pick an existing conversation and interact
    assistants.forEach((assistant) => {
      test(`IXHS-5161-5163:interact via existing conversation (assistant context: ${assistant})`, async ({
        chatWindow,
        assert,
        prompt,
        leftSideMenu,
      }) => {
        console.log("Running conversation-interaction test for assistant:", assistant);

        // Instead of selecting assistant, select an existing conversation
        const convoTitle = await leftSideMenu.selectFirstConversation();

        // Ask about earlier conversation context to validate the context builder
        const query = "What did I ask?";
        await prompt.enterTextInTextarea(query);

        // Capture response content (pass convoTitle for logging purposes)
        const actualContent = await chatWindow.getAnyContentFromChatResponse(convoTitle);
        // Expect the assistant to refer to previous user input (phrases like "you said" or "you asked")
        const searchText = /you said|requested|you asked/i;
        await assert.assertMatchesRegex(
          actualContent,
          searchText,
          `Context builder didn't reference previous conversation for: ${convoTitle}`
        );
      });
    });

    test.afterEach(async ({ page }) => {
      await page.close();
    });
  }
);
