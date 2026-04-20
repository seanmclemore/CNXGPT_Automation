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
      test(
        `IXHS-5161-5163:interact via existing conversation (assistant context: ${assistant})`,
        { tag: ["@cnxgpt-release-2.0"] },
        async ({ chatWindow, assert, prompt, leftSideMenu }) => {
          console.log("Running conversation-interaction test for assistant:", assistant);

          // Instead of selecting assistant, select an existing conversation
          const convoTitle = await leftSideMenu.selectFirstConversation();

          // Ask about earlier conversation context to validate the context builder
          const query = "What did I ask?";
          await prompt.enterTextInTextarea(query);

          // Capture response content (pass convoTitle for logging purposes)
          // Retry up to 3 times to allow the assistant to fully process context before asserting
          let actualContent;
          const searchText = /you said|requested|you asked|earlier|previous|mentioned|told me|last time/i;
          for (let retry = 0; retry < 3; retry++) {
            actualContent = await chatWindow.getAnyContentFromChatResponse(convoTitle);
            if (searchText.test(actualContent)) {
              break;
            }
            if (retry < 2) {
              console.log(
                `Retry ${retry + 1}: context builder didn't reference previous conversation yet, retrying...`
              );
              await new Promise((resolve) => setTimeout(resolve, 2000));
            }
          }
          await assert.assertMatchesRegex(
            actualContent,
            searchText,
            `Context builder didn't reference previous conversation for: ${convoTitle}`
          );
        }
      );
    });
  }
);
