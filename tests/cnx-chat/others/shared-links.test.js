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

import { test } from "@playwright/test";
import { Assertions } from "../../../utils/assertions";
import { PageFactory } from "../../../components/pageFactory";

test.describe("Shared Links", { tag: ["@feature=other-tests", "@cnxchatRegression"] }, () => {
  let loginPage;
  let assert;
  let prompt;
  let page;
  let chatWindow;
  let leftSideMenu;
  let factory;
  let assistantLibrary;

  test.beforeEach(async ({ page: p }) => {
    page = p;
    factory = new PageFactory(page);
    loginPage = factory.createComponent("login");
    leftSideMenu = factory.createComponent("leftMenu");
    prompt = factory.createComponent("prompt");
    chatWindow = factory.createComponent("chatWindow");
    assistantLibrary = factory.createComponent("assistantLibrary");
    assert = new Assertions(page);

    // @ts-ignore
    await loginPage.navigateToLogin();
    // @ts-ignore
    await loginPage.tryClickSignInButton();
  });

  test.afterEach(async () => {
    await page.close();
  });

  test("TC-122-Shared Links through left panel", async () => {
    const promptMessage = "Can you tell me a fun fact?";
    await assistantLibrary.selectAssistantFromLibrary("SmartDev");
    await prompt.enterTextInTextarea(promptMessage);
    const chatResponse = await chatWindow.captureResponse(promptMessage);
    console.log(chatResponse);
    await leftSideMenu.leftPanelShareLink();
    await leftSideMenu.createSharedLink(promptMessage);
    const linkResponse = await leftSideMenu.copyLinkNewWindow(promptMessage);
    console.log(linkResponse);
    assert.assertTrue(chatResponse.includes(linkResponse), "Prompt response matches");
  });

  test("TC-123-Shared Links through Export Menu", async () => {
    const promptMessage = "Can you tell me a fun fact?";
    await assistantLibrary.selectAssistantFromLibrary("SmartDev");
    await prompt.enterTextInTextarea(promptMessage);
    const chatResponse = await chatWindow.captureResponse(promptMessage);
    console.log(chatResponse);
    await leftSideMenu.headerShareLink();
    const linkResponse = await leftSideMenu.copyLinkNewWindow(promptMessage);
    console.log(linkResponse);
    assert.assertTrue(chatResponse.includes(linkResponse), `Prompt response matches`);
  });

  test.skip("TC-119,120-Shared Links through Profile settings", async () => {
    const promptMessage = "Can you tell me a fun fact?";
    await assistantLibrary.selectAssistantFromLibrary("SmartDev");
    await prompt.enterTextInTextarea(promptMessage);
    const chatResponse = await chatWindow.captureResponse(promptMessage);
    console.log(chatResponse);
    const captureResponse = await leftSideMenu.profileSharedLinkSteps(promptMessage);
    console.log(captureResponse);
    assert.assertEquals(chatResponse, captureResponse, "Prompt response matches");
  });
});
