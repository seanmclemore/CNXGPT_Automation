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
 * **IXHS-1322**: Verify generate image tool is available and functional
 * **IXHS-6179**: Generate image(s) successfully
 * **IXHS-6180**: Continue chat/conversation after image generation
 * **IXHS-6181**: Verify no interruption during generation of long image prompt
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

  // IXHS-1322: Verify generate image tool is available and produces an image
  assistants.forEach((assistant) => {
    test(
      `IXHS-1322: Verify generate image tool produces image for ${assistant}`,
      { tag: ["@IXHS-6607"] },
      async ({ chatWindow, assert }) => {
        const query = "Generate an image of a sunset over the ocean.";
        await chatWindow.sendMessageToAssistant(assistant, query);
        const isImageVisible = await chatWindow.validateGeneratedImage();
        await assert.assertTrue(
          isImageVisible,
          `Expected generate image tool to produce a visible image for ${assistant}`
        );
        console.log(`IXHS-1322: Generate image tool produced image for ${assistant}`);
      }
    );
  });

  // IXHS-6179: Generate image(s) successfully with multiple prompts
  assistants.forEach((assistant) => {
    test(
      `IXHS-6179: Generate image successfully for ${assistant}`,
      { tag: ["@IXHS-6607"] },
      async ({ chatWindow, prompt, assert }) => {
        // Generate first image
        const query1 = "Generate an image of a red sports car parked in front of a modern building.";
        await chatWindow.sendMessageToAssistant(assistant, query1);
        const firstImageVisible = await chatWindow.validateGeneratedImage();
        await assert.assertTrue(firstImageVisible, `Expected first image to be visible for ${assistant}`);
        console.log(`IXHS-6179: First image generated successfully for ${assistant}`);

        // Generate second image in the same conversation
        const query2 = "Now generate an image of a blue motorcycle next to the car.";
        await prompt.enterTextInTextarea(query2);
        const secondImageVisible = await chatWindow.validateGeneratedImage();
        await assert.assertTrue(secondImageVisible, `Expected second image to be visible for ${assistant}`);
        console.log(`IXHS-6179: Second image generated successfully for ${assistant}`);
      }
    );
  });

  // IXHS-6180: Continue chat/conversation after image generation
  assistants.forEach((assistant) => {
    test(
      `IXHS-6180: Continue conversation after image generation for ${assistant}`,
      { tag: ["@IXHS-6607"] },
      async ({ chatWindow, prompt, assert }) => {
        // Generate an image first
        const imageQuery = "Generate an image of a cozy coffee shop interior.";
        await chatWindow.sendMessageToAssistant(assistant, imageQuery);
        const isImageVisible = await chatWindow.validateGeneratedImage();
        await assert.assertTrue(isImageVisible, `Expected image to be visible for ${assistant}`);
        console.log(`Image generated, now continuing conversation for ${assistant}`);

        // Continue with a text-based follow-up question
        const followUpQuery = "Describe what makes a coffee shop cozy and inviting.";
        await prompt.enterTextInTextarea(followUpQuery);
        const response = await chatWindow.getAnyContentFromChatResponse(assistant);
        await assert.assertTrue(
          response.length > 0,
          `Expected a text response after image generation for ${assistant}, got empty response`
        );
        console.log(`IXHS-6180: Conversation continued after image generation for ${assistant}`);
      }
    );
  });

  // IXHS-6181: Verify no interruption during generation of long image prompt
  assistants.forEach((assistant) => {
    test(
      `IXHS-6181: Verify no interruption during long image prompt for ${assistant}`,
      { tag: ["@IXHS-6607"] },
      async ({ chatWindow, assert }) => {
        const longPrompt =
          "Generate a highly detailed image of a futuristic cityscape at night with neon lights reflecting off " +
          "wet streets, flying vehicles soaring between towering skyscrapers, holographic advertisements displaying " +
          "various products, people walking on elevated walkways, a large full moon in the background partially " +
          "obscured by clouds, and a monorail system weaving through the buildings with its windows glowing warmly.";
        await chatWindow.sendMessageToAssistant(assistant, longPrompt);
        const isImageVisible = await chatWindow.validateGeneratedImage(90000);
        await assert.assertTrue(
          isImageVisible,
          `Expected image from long prompt to be visible for ${assistant} without interruption`
        );
        console.log(`IXHS-6181: Long image prompt completed without interruption for ${assistant}`);
      }
    );
  });
});
