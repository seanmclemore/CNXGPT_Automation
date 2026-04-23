/**
 * @module Assistants API - Retrieve Assistant
 *
 * IXHS-5171: Verify Retrieve Assistant follows existing OpenAI behavior
 */
import { test } from "../../../../fixtures/api.fixture";

const randomNum = Date.now();
const assistantName = `RetrieveTest-${randomNum}`;
let assistantId;

test.describe(
  "Assistants API - Retrieve Assistant",
  { tag: ["@api", "@api-assistants", "@feature=assistants", "@IXHS-6477"] },
  () => {
    test.beforeEach(async ({ assistantClient, assert }) => {
      const response = await assistantClient.createAssistant({
        name: assistantName,
        description: "Retrieve test assistant",
        instructions: "You are a helpful assistant",
        model: "gpt-5.4",
      });
      await assert.assertEquals(201, response.status, "Expected 201 when creating assistant");
      assistantId = response.data.id;
      console.log(`Created assistant: ${assistantId}`);
    });

    test.afterEach(async ({ assistantClient }) => {
      if (assistantId) {
        await assistantClient.deleteAssistant(assistantId);
        console.log(`Cleaned up assistant: ${assistantId}`);
      }
    });

    test(
      "IXHS-5171: Retrieve Assistant returns correct structure and data",
      {},
      async ({ assistantClient, assert }) => {
        const response = await assistantClient.getAssistant(assistantId);
        await assert.assertEquals(200, response.status, "Expected 200 when retrieving assistant");

        const assistant = response.data;
        console.log(`Retrieved assistant: ${assistant.name}`);

        // Verify required OpenAI-compatible fields
        await assert.assertHasProperty(assistant, "id");
        await assert.assertHasProperty(assistant, "name");
        await assert.assertHasProperty(assistant, "description");
        await assert.assertHasProperty(assistant, "instructions");
        await assert.assertHasProperty(assistant, "model");
        await assert.assertHasProperty(assistant, "tools");
        await assert.assertHasProperty(assistant, "metadata");

        // Verify values match what was created
        await assert.assertEquals(assistantId, assistant.id, "Assistant ID should match");
        await assert.assertEquals(assistantName, assistant.name, "Assistant name should match");
        await assert.assertEquals("Retrieve test assistant", assistant.description, "Description should match");
        await assert.assertEquals("You are a helpful assistant", assistant.instructions, "Instructions should match");
        await assert.assertEquals("gpt-5.4", assistant.model, "Model should match");

        console.log("Confirmed: Retrieved assistant matches created data");
      }
    );

    test("IXHS-5171: Retrieve non-existent assistant returns error", {}, async ({ assistantClient, assert }) => {
      // Backend wraps OpenAI's 404 in a 500, which makeRequest throws on
      let caughtError = null;
      try {
        await assistantClient.getAssistant("asst_nonexistent_000000");
      } catch (e) {
        caughtError = e;
      }
      await assert.assertIsTruthy(caughtError, "Expected error when retrieving non-existent assistant");
      console.log(`Error status: ${caughtError?.response?.status || caughtError?.message}`);
      console.log("Confirmed: error returned for non-existent assistant");
    });
  }
);
