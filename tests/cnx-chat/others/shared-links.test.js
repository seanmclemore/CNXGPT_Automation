//@ts-check
/**
 * @module Sharedlinks
 *
 * This module tests the shared links carries the same conversation as in chat window.
 *
 * The test suite includes:
 *
 * 1. **Setup**: Initializes a session and page components before each test.
 *
 * 2. **Test Cases Covered**:
 *    - **Sharedlinks**: checks the same conversation in left side panel, settings and export/share menu
 *       as initiated by existing assitant.
 *
 * @author Lalitha
 */

import { test } from "../../../fixtures/base.fixture";

test.describe("Shared Links", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();

    await loginPage.tryClickSignInButton();
  });

  test("TC-122-Shared Links through left panel", async ({
    assistantLibrary,
    prompt,
    leftSideMenu,
    assert,
    chatWindow,
  }) => {
    const promptMessage = "Can you tell me a fun fact?";
    await assistantLibrary.selectAssistantFromLibrary("SmartDev");
    await prompt.enterTextInTextarea(promptMessage);
    const chatResponse = await chatWindow.captureResponse(promptMessage);
    console.log("Chat Response:", chatResponse);
    await leftSideMenu.leftPanelShareLink();
    await leftSideMenu.createSharedLink(promptMessage);
    const linkResponse = await leftSideMenu.copyLinkNewWindow(promptMessage);
    console.log("Link Response:", linkResponse);

    // Compare the actual chat response in the new window with the original chat response
    // Assuming copyLinkNewWindow returns the chat response from the shared link
    assert.assertTrue(
      linkResponse && chatResponse && linkResponse.trim() === chatResponse.trim(),
      `Prompt response matches: expected "${chatResponse}", got "${linkResponse}"`
    );
  });

  test("TC-123-Shared Links through Export Menu", async ({
    assistantLibrary,
    prompt,
    leftSideMenu,
    assert,
    chatWindow,
  }) => {
    const promptMessage = "Can you tell me a fun fact?";
    await assistantLibrary.selectAssistantFromLibrary("SmartDev");
    await prompt.enterTextInTextarea(promptMessage);
    const chatResponse = await chatWindow.captureResponse(promptMessage);
    console.log(chatResponse);
    await leftSideMenu.headerShareLink();
    const linkResponse = await leftSideMenu.copyLinkNewWindow(promptMessage);
    console.log(linkResponse);
    assert.assertTrue(
      linkResponse && chatResponse && linkResponse.trim() === chatResponse.trim(),
      `Prompt response matches: expected "${chatResponse}", got "${linkResponse}"`
    );
  });
  test.afterEach(async ({ page }) => {
    await page.close();
  });
});
