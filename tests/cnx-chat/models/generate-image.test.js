//@ts-check
/**
 * @module Generate images
 *
 * This module tests generate image fearture
 * The test suite includes:
 * 1. **Setup**: Initializes a session and page components before each test.
 * 2. **Test Cases Covered**:
 * **Generate Customized Portraits**: - Test Case
 * **Generate Product Recommendations** - Test Case
 * **Generate Creating Detailed Urban Scenes** - Test Case
 * **Generate Abstract Art Generatione** - test Case
 * ** Generate a high-resolution image** - Test Case
 * ** Check for Attach txt file containing pii data ** - Test Case
 * @author Sumit Agrawal
 */

import { test } from "../../../fixtures/base.fixture";
import { join } from "path";
import { readFileSync } from "fs";

const assistantsFilePath = join(__dirname, "../../../test-data/assistants.json");
const assistantsData = JSON.parse(readFileSync(assistantsFilePath).toString());
const assistants = assistantsData.assistants;

test.describe("Generate image", { tag: ["@feature=models", "@cnxchatRegression"], retries: 1 }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigateToLogin();
    await loginPage.tryClickSignInButton();
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });

  assistants.forEach((assistant) => {
    // Test Case: Generate Customized Portraits
    test(
      `IXHS-331: Customized Portraits ${assistant}`,
      { tag: ["@cnxchatSmoke", "@productionSmoke"] },
      async ({ chatWindow, assert }) => {
        console.log("Running test for:", assistant);
        const query = "Generate a portrait of a person with short brown hair, wearing glasses, and smiling.";
        await chatWindow.sendMessageToAssistant(assistant, query);
        const isImageVisible = await chatWindow.validateGeneratedImage();
        await assert.assertTrue(isImageVisible, `Expected image to be visible, but it is not.`);
      }
    );
  });

  assistants.forEach((assistant) => {
    // Test Case: Generate Product Recommendations
    test(`Personalized Product Recommendations ${assistant}`, async ({ chatWindow, assert }, testInfo) => {
      console.log(`Retry attempt #${testInfo.retry} for ${assistant}`);
      const query =
        "Create an image of a custom-designed pair of running shoes based on the description: lightweight, breathable, and with a red and black color scheme.";
      await chatWindow.sendMessageToAssistant(assistant, query);
      const isImageVisible = await chatWindow.validateGeneratedImage();
      await assert.assertTrue(isImageVisible, `Expected image to be visible, but it is not.`);
    });
  });

  assistants.forEach((assistant) => {
    // Test Case: Generate Creating Detailed Urban Scenes
    test(`Creating Detailed Urban Scenes ${assistant}`, async ({ chatWindow, assert }, testInfo) => {
      console.log(`Retry attempt #${testInfo.retry} for ${assistant}`);
      const query =
        "Generate an image of a bustling city street with detailed buildings, cars, and pedestrians during the day.";
      await chatWindow.sendMessageToAssistant(assistant, query);
      const isImageVisible = await chatWindow.validateGeneratedImage();
      await assert.assertTrue(isImageVisible, `Expected image to be visible, but it is not.`);
    });
  });

  assistants.forEach((assistant) => {
    // Test Case: Generate Abstract Art Generation
    test(`Abstract Art Generation ${assistant}`, async ({ chatWindow, assert }, testInfo) => {
      console.log(`Retry attempt #${testInfo.retry} for ${assistant}`);
      const query = "Create an abstract painting with vibrant colors and geometric shapes.";
      await chatWindow.sendMessageToAssistant(assistant, query);
      const isImageVisible = await chatWindow.validateGeneratedImage();
      await assert.assertTrue(isImageVisible, `Expected image to be visible, but it is not.`);
    });
  });

  assistants.forEach((assistant) => {
    // Test Case: Generate a high-resolution image
    test(`Generate a high-resolution image ${assistant}`, async ({ chatWindow, assert }, testInfo) => {
      console.log(`Retry attempt #${testInfo.retry} for ${assistant}`);
      const query =
        "Generate a high-resolution image of a serene mountain landscape with a clear sky and a calm lake in the foreground.";
      await chatWindow.sendMessageToAssistant(assistant, query);
      const isImageVisible = await chatWindow.validateGeneratedImage();
      await assert.assertTrue(isImageVisible, `Expected image to be visible, but it is not.`);
    });
  });
});
