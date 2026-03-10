import { test } from "../../../fixtures/base.fixture";
import { getRandomNumber } from "../../../utils/random-number-helper";

const assistantCount = 6000;

const randomMessages = ["hi", "hello", "how are you"];

function getRandomMessages(count) {
  const shuffled = [...randomMessages].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

test.describe("Create assistants and start random conversations", { tag: ["@feature=conversations"] }, () => {
  for (let i = 1; i <= assistantCount; i++) {
    test(`Assistant ${i}: Create assistant and have a random conversation`, async ({
      loginPage,
      rightMenu,
      header,
      assistantLibrary,
      chatWindow,
      assert,
      prompt,
      page,
    }) => {
      const randomNum = getRandomNumber(100000, 999999);
      const assistantName = `automation-Chat${randomNum}`;
      const conversationCount = getRandomNumber(1, 3);
      const messages = getRandomMessages(conversationCount);

      console.log(`Creating assistant: ${assistantName} with ${conversationCount} message(s)`);

      await loginPage.navigateToLogin();
      await loginPage.tryClickSignInButton();
      await header.createAssistantBtn.waitFor({ state: "visible" });
      await header.createAssistantBtn.click();
      await assistantLibrary.expandAssistantBuilderIfCollapsed();
      await rightMenu.createNewAssistant(assistantName, "test", "test", "CX", "Private");

      console.log("Selecting the created assistant from library");
      const homeBtn = page.getByTestId("home-button").first();
      await homeBtn.waitFor({ state: "visible" });
      await homeBtn.click();
      await assistantLibrary.searchAssistant(assistantName);
      await page.waitForTimeout(2000);
      await page.locator(`h3[title="${assistantName}"]`).first().click();

      for (const [index, message] of messages.entries()) {
        if (index > 0) {
          console.log("Starting a new conversation");
          await page.getByTestId("new-conversation-button").click();
          await homeBtn.waitFor({ state: "visible" });
          await homeBtn.click();
          await assistantLibrary.searchAssistant(assistantName);
          await page.waitForTimeout(2000);
          await page.locator(`h3[title="${assistantName}"]`).first().click();
        }

        console.log(`Sending message ${index + 1}/${conversationCount}: "${message}"`);
        await prompt.enterTextInTextarea(message);

        console.log("Verifying the assistant response");
        const actualContent = await chatWindow.getAnyContentFromChatResponse(assistantName);
        await assert.assertIsTruthy(
          actualContent,
          `Assistant ${assistantName} did not return a response for message: "${message}"`
        );
        console.log(`Response received for message ${index + 1}: ${actualContent.substring(0, 100)}...`);
      }
    });
  }
});
