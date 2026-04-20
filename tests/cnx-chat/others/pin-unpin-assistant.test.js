/**
 * @module Pin/Unpin Assistant
 *
 * IXHS-1344: Verify new conversation button displays in the left navigation above pinned assistant
 * IXHS-1415: Verify user should be able to pin the assistant using pin icon on assistant card
 * IXHS-1416: Verify user should be able to unpin the assistant using pin icon on assistant card
 * IXHS-1417: Verify if there are no pinned assistant then it should display message no pinned assistant
 * IXHS-1419: Verify assistants within the pinned section should be ordered by the most recently pinned first
 * IXHS-1493: Verify user is able to unpin the assistant from left side panel by clicking the pin button
 * IXHS-1781: Verify pinned assistant name should be truncated and tooltip display upon hovering it
 * IXHS-2123: Verify pinned assistant name is visible after starting a new conversation
 */
import { test } from "../../../fixtures/base.fixture";

const ASSISTANT_NAME = "Hello";

test.describe("Pin/Unpin Assistant", { tag: ["@feature=assistants", "@cnxchatRegression", "@IXHS-6485"] }, () => {
  test.beforeEach(async ({ loginPage, leftSideMenu }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
    await leftSideMenu.unpinAllAssistants();
  });

  test.afterEach(async ({ leftSideMenu }) => {
    await leftSideMenu.unpinAllAssistants();
  });

  test(
    "IXHS-1417, IXHS-1344, IXHS-1415, IXHS-1416: Verify default pinned state, pin from card, and unpin from card",
    { tag: ["@cnxgpt-release-2.0"] },
    async ({ assistantLibrary, leftSideMenu, assert }) => {
      // IXHS-1417: Verify "No pinned assistants" message when none are pinned
      await assert.assertElementVisible(leftSideMenu.pinnedSection);
      await assert.assertElementVisible(leftSideMenu.noPinnedMsg);
      console.log("IXHS-1417: 'No pinned assistants' message is displayed");

      // IXHS-1344: Verify New Chat button is above the Pinned assistants section
      await assert.assertElementVisible(leftSideMenu.newConversationBtn);
      const newChatBox = await leftSideMenu.newConversationBtn.boundingBox();
      const pinnedBox = await leftSideMenu.pinnedSection.boundingBox();
      await assert.assertTrue(
        newChatBox.y < pinnedBox.y,
        "New Chat button should be positioned above the Pinned assistants section"
      );
      console.log("IXHS-1344: New Chat button is above Pinned assistants section");

      // IXHS-1415: Pin an assistant using the pin icon on the assistant card
      await assistantLibrary.navigateToLibrary();
      await assistantLibrary.pinAssistantFromCard(ASSISTANT_NAME);
      const pinnedAssistant = leftSideMenu.getPinnedAssistant(ASSISTANT_NAME);
      await assert.assertElementVisible(pinnedAssistant, 10000);
      console.log(`IXHS-1415: "${ASSISTANT_NAME}" pinned successfully from card`);

      // IXHS-1416: Unpin the assistant using the pin icon on the assistant card
      await assistantLibrary.unpinAssistantFromCard(ASSISTANT_NAME);
      await assert.assertElementNotVisible(pinnedAssistant, 10000);
      await assert.assertElementVisible(leftSideMenu.noPinnedMsg);
      console.log(`IXHS-1416: "${ASSISTANT_NAME}" unpinned successfully from card`);
    }
  );

  test(
    "IXHS-1493, IXHS-1419: Verify unpin from sidebar and pinned order is most recent first",
    { tag: ["@cnxgpt-release-2.0"] },
    async ({ assistantLibrary, leftSideMenu, assert }) => {
      await assistantLibrary.navigateToLibrary();

      // IXHS-1493: Pin an assistant, then unpin from the left sidebar
      await assistantLibrary.pinAssistantFromCard(ASSISTANT_NAME);
      const pinnedAssistant = leftSideMenu.getPinnedAssistant(ASSISTANT_NAME);
      await assert.assertElementVisible(pinnedAssistant, 10000);

      await leftSideMenu.unpinAssistantFromSidebar(ASSISTANT_NAME);
      await assert.assertElementNotVisible(pinnedAssistant, 10000);
      await assert.assertElementVisible(leftSideMenu.noPinnedMsg);
      console.log("IXHS-1493: Unpinned assistant from left side panel");

      // IXHS-1419: Pin two assistants and verify ordering (most recent first)
      const cards = assistantLibrary.getAssistantCards();
      await cards.first().waitFor({ state: "visible" });
      const firstName = await cards.nth(0).locator("h3").first().textContent();
      const secondName = await cards.nth(1).locator("h3").first().textContent();

      await assistantLibrary.pinAssistantFromCard(firstName);
      await leftSideMenu.getPinnedAssistant(firstName).waitFor({ state: "visible", timeout: 10000 });

      await assistantLibrary.pinAssistantFromCard(secondName);
      await leftSideMenu.getPinnedAssistant(secondName).waitFor({ state: "visible", timeout: 10000 });

      // Most recently pinned should be first in the list
      const pinnedNames = await leftSideMenu.getPinnedAssistantNames();
      await assert.assertEquals(secondName, pinnedNames[0], `Expected most recently pinned "${secondName}" first`);
      await assert.assertEquals(firstName, pinnedNames[1], `Expected earlier pinned "${firstName}" second`);
      console.log("IXHS-1419: Pinned assistants ordered by most recently pinned first");
    }
  );

  test(
    "IXHS-1781, IXHS-2123: Verify pinned name truncation with tooltip and persistence after new conversation",
    { tag: ["@cnxgpt-release-2.0"] },
    async ({ assistantLibrary, leftSideMenu, chatWindow, assert }) => {
      await assistantLibrary.navigateToLibrary();
      await assistantLibrary.pinAssistantFromCard(ASSISTANT_NAME);

      const pinnedAssistant = leftSideMenu.getPinnedAssistant(ASSISTANT_NAME);
      await assert.assertElementVisible(pinnedAssistant, 10000);

      // IXHS-1781: Verify truncation class and tooltip on the name span
      const nameSpan = pinnedAssistant.locator("span.truncate");
      await assert.assertElementVisible(nameSpan);

      const titleAttr = await nameSpan.getAttribute("title");
      await assert.assertIsTruthy(titleAttr, "Name span should have a title tooltip");
      await assert.assertTextToContain(titleAttr, ASSISTANT_NAME, "Tooltip should contain assistant name");
      console.log(`IXHS-1781: Tooltip title="${titleAttr}"`);

      const textOverflow = await nameSpan.evaluate((el) => window.getComputedStyle(el).textOverflow);
      await assert.assertEquals("ellipsis", textOverflow, "Name span should have text-overflow: ellipsis");
      console.log("IXHS-1781: Pinned assistant name has truncation with tooltip");

      // IXHS-2123: Start a new conversation and verify pinned name persists
      await assistantLibrary.selectAssistantFromLibrary(ASSISTANT_NAME);
      await chatWindow.prompt.enterTextInTextarea("Hello, quick test");
      await chatWindow._waitForConversationToComplete();
      console.log("Started a new conversation");

      await assert.assertElementVisible(pinnedAssistant, 10000);
      console.log("IXHS-2123: Pinned assistant name remains visible after starting new conversation");
    }
  );
});
