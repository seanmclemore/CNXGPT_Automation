/**
 * @module Assistants API - Update Assistant
 *
 * IXHS-5172: Verify Update Assistant follows existing OpenAI behavior
 */
import { test } from "../../../../fixtures/api.fixture";

const randomNum = Date.now();
const assistantName = `UpdateTest-${randomNum}`;
let assistantId;

test.describe(
  "Assistants API - Update Assistant",
  { tag: ["@api", "@api-assistants", "@feature=assistants", "@IXHS-6477"] },
  () => {
    test.beforeEach(async ({ assistantClient, assert }) => {
      const response = await assistantClient.createAssistant({
        name: assistantName,
        description: "Update test assistant",
        instructions: "You are a helpful assistant",
        model: "gpt-4o",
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
      "IXHS-5172: Update Assistant name and description persists changes",
      {},
      async ({ assistantClient, assert }) => {
        const updatedName = `Updated-${randomNum}`;
        const updatedDescription = "Updated description via API";
        const updatedInstructions = "You are an updated helpful assistant";

        // Update the assistant
        const updateResponse = await assistantClient.updateAssistant(assistantId, {
          name: updatedName,
          description: updatedDescription,
          instructions: updatedInstructions,
        });
        await assert.assertEquals(200, updateResponse.status, "Expected 200 when updating assistant");
        console.log("Update request succeeded");

        // Retrieve and verify changes persisted
        const getResponse = await assistantClient.getAssistant(assistantId);
        await assert.assertEquals(200, getResponse.status, "Expected 200 when retrieving updated assistant");

        const assistant = getResponse.data;
        await assert.assertEquals(updatedName, assistant.name, "Updated name should match");
        await assert.assertEquals(updatedDescription, assistant.description, "Updated description should match");
        await assert.assertEquals(updatedInstructions, assistant.instructions, "Updated instructions should match");

        console.log("Confirmed: Updated fields persisted correctly");
      }
    );

    test("IXHS-5172: Update non-existent assistant returns error", {}, async ({ assistantClient, assert }) => {
      let caughtError = null;
      try {
        await assistantClient.updateAssistant("asst_nonexistent_000000", {
          name: "Should not work",
        });
      } catch (e) {
        caughtError = e;
      }
      await assert.assertIsTruthy(caughtError, "Expected error when updating non-existent assistant");
      console.log(`Error status: ${caughtError?.response?.status || caughtError?.message}`);
      console.log("Confirmed: error returned for updating non-existent assistant");
    });
  }
);
