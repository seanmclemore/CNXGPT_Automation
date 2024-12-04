/**
 * @module VoiceworxLogin
 *
 * This module includes test cases for voiceworx login page.
 *
 * @author Sean Mclemore
 */

import { test } from "@playwright/test";
import { Assertions } from "../../utils/assertions";
import { PageFactory } from "../../components/pageFactory";

test.describe("Verify user is able to sign in @voiceworxRegression", () => {
  let voiceworxLoginPage;
  let assert;
  let factory;
  let voiceworxHeader;

  test.beforeEach(async ({ page }) => {
    factory = new PageFactory(page);
    voiceworxLoginPage = factory.createPage("voiceworxSignInPage");
    voiceworxHeader = factory.createComponent("voiceworxHeader");
    assert = new Assertions(page);
    await voiceworxLoginPage.signInToVoiceworx();
  });

  test("Verify main menu header", async () => {
    console.log("Running test for verify main menu header...");
    const isHeaderVisible = await voiceworxHeader.verifyHeader();
    await assert.assertTrue(isHeaderVisible, "Unable to sign in");
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });
});
