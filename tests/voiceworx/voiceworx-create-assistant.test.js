/**
 * @module VoiceworxAssistant
 *
 * This module includes test cases for voiceworx login page.
 *
 * Covers the following scenarios:
 * HGPT-793 create new voiceworx assistant
 * HGPT-819 search voiceworx assistant
 * HGPT-792 delete voiceworx assistant
 * @author Sean Mclemore
 */
import { test } from "@playwright/test";
import { Assertions } from "../../utils/assertions";
import { PageFactory } from "../../components/pageFactory";

const randomNum = Math.floor(Math.random() * 1000000);
const assistantName = "QA-Voiceworx" + randomNum;

test.describe("Create assistants @voiceworxRegression", () => {
  let voiceworxLoginPage;
  let assert;
  let factory;
  let voiceworxBlueprint;
  let assistantPublishList;

  test.beforeEach(async ({ page }) => {
    factory = new PageFactory(page);
    voiceworxLoginPage = factory.createPage("voiceworxSignInPage");
    voiceworxBlueprint = factory.createComponent("blueprint");
    assistantPublishList = factory.createComponent("assistantPublishList");
    assert = new Assertions(page);
    await voiceworxLoginPage.signInToVoiceworx();
  });

  test("Create new assistant", async () => {
    console.log("Running test for creating voiceworx assistant...");
    await voiceworxBlueprint.createAssistant(assistantName, "any description");
    const isDisplayed = await assistantPublishList.verifyAssistantName(assistantName);
    await assert.assertTrue(isDisplayed, "Assistant name is not displayed in the assistant publish list");
  });

  test.afterEach(async ({ page }) => {
    await assistantPublishList.deleteVoiceworxAssistant(assistantName);
    await page.close();
  });
});
