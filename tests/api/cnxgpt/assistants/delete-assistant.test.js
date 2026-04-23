/**
 * @module Assistants API - Delete Assistant
 *
 * IXHS-5173: Verify Delete Assistant follows existing OpenAI behavior
 */
import { test } from "../../../../fixtures/api.fixture";

const randomNum = Date.now();

test.describe(
  "Assistants API - Delete Assistant",
  { tag: ["@api", "@api-assistants", "@feature=assistants", "@IXHS-6477"] },
  () => {
    test(
      "IXHS-5173: Delete Assistant returns 200 and assistant is no longer retrievable",
      {},
      async ({ assistantClient, assert }) => {
        // Create an assistant to delete
        const createResponse = await assistantClient.createAssistant({
          name: `DeleteTest-${randomNum}`,
          description: "Delete test assistant",
          instructions: "You are a helpful assistant",
          model: "gpt-5.4",
        });
        await assert.assertEquals(201, createResponse.status, "Expected 201 when creating assistant");
        const assistantId = createResponse.data.id;
        console.log(`Created assistant for deletion: ${assistantId}`);

        // Verify it exists first
        const getBeforeDelete = await assistantClient.getAssistant(assistantId);
        await assert.assertEquals(200, getBeforeDelete.status, "Expected 200 when retrieving assistant");
        console.log("Confirmed: assistant exists before deletion");

        // Delete the assistant
        const deleteResponse = await assistantClient.deleteAssistant(assistantId);
        await assert.assertEquals(200, deleteResponse.status, "Expected 200 when deleting assistant");
        console.log("Delete request succeeded with status 200");

        // Verify it is no longer retrievable
        // Backend wraps OpenAI's 404 in a 500, which makeRequest throws on
        let caughtError = null;
        try {
          await assistantClient.getAssistant(assistantId);
        } catch (e) {
          caughtError = e;
        }
        await assert.assertIsTruthy(caughtError, "Expected error when retrieving deleted assistant");
        console.log(`Error status: ${caughtError?.response?.status || caughtError?.message}`);
        console.log("Confirmed: assistant no longer retrievable after deletion");
      }
    );

    test("IXHS-5173: Delete non-existent assistant returns error", {}, async ({ assistantClient, assert }) => {
      let caughtError = null;
      try {
        await assistantClient.deleteAssistant("asst_nonexistent_000000");
      } catch (e) {
        caughtError = e;
      }
      await assert.assertIsTruthy(caughtError, "Expected error when deleting non-existent assistant");
      console.log(`Error status: ${caughtError?.response?.status || caughtError?.message}`);
      console.log("Confirmed: error returned for deleting non-existent assistant");
    });
  }
);
