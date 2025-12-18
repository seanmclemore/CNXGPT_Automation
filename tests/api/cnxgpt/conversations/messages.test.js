import { test } from "../../../../fixtures/api.fixture";
import { findMessageArrayContaining } from "../../../../utils/chat-parser";
import { findMessageIDInArray } from "../../../../utils/chat-parser";

/**
 * Stores the response from GET message API using conversation ID.
 * @type {Object}
 */
let messageByIdResponse;

/**
 * Stores the first available conversation ID from setup.
 * @type {string}
 */
let firstConvoId;

/**
 * Conversation ID used for message creation and deletion.
 * @type {string}
 */
let conversationId;

/**
 * Stores response from DELETE message ID API.
 * @type {Object}
 */
let deleteMessageByIdResponse;

/**
 * Stores error response from POST message using deleted ID.
 * @type {Object}
 */
let postConvMessIDError;

/**
 * Keys within a message object used for keyword search.
 * @type {string[]}
 */
const keysToSearch = ["text"];

/**
 * Keyword used for filtering messages based on content.
 * @type {string}
 */
const keyword = "What is the color of the sky?";

/**
 * Test suite for Message API: Create, Fetch, and Delete Message ID using Conversation ID.
 * @tag @api @api-conversations
 */
test.describe(
  "Messages API - Create, Fetch and Delete Message ID using Conversation ID",
  { tag: ["@api", "@api-conversations"] },
  () => {
    /**
     * Setup before each test:
     * - Sends a chat message to generate a conversation.
     * - Fetches conversation list to get the first conversation ID.
     */
    test.beforeEach(async ({ conversationsClient, assistantClient, assert }) => {
      const messageData = {
        text: "what is the colour of the sky",
        assistant_id: "asst_xQQAXZtPzvoRixOc5nKB9DTr",
      };

      const chatResponse = await assistantClient.chatWithAssistant(messageData);
      await assert.assertEquals(200, chatResponse.status, "Expected response status to be 200");
      const chatData = chatResponse.data;
      console.log("Print chatData ---", chatData);

      const response = await conversationsClient.getConversations();
      await assert.assertEquals(200, response.status, "Expected response status to be 200");

      if (!response.data.conversations || response.data.conversations.length === 0) {
        console.log("No conversations found, skipping test setup.");
        return;
      }

      const conversationsResponse = response.data.conversations[0];
      firstConvoId = conversationsResponse.conversationId;
      console.log("Id to fetch", firstConvoId);
    });

    /**
     * Cleanup after each test:
     * - Deletes the conversation ID if it was created during the test.
     */
    test.afterEach(async ({ conversationsClient, assert }) => {
      if (conversationId) {
        const deleteResponse = await conversationsClient.deleteConversationById(conversationId);
        await assert.assertEquals(201, deleteResponse.status, "Expected response status to be 201");
      }
    });

    /**
     * Test to verify fetching messages using a conversation ID.
     * Validates that message contains the specified keyword.
     */
    test("HGPT 1516 - Message API - Verify get api to fetch message using conversation id", async ({
      messagesClient,
      assert,
    }) => {
      console.log("Get Message API...");
      messageByIdResponse = await messagesClient.getMessage(firstConvoId);
      await assert.assertEquals(200, messageByIdResponse.status, "Expected response status to be 200");

      const messageData = messageByIdResponse.data;
      console.log("Message Data --", messageData);

      const filteredData = findMessageArrayContaining(messageData, keyword, keysToSearch);
      if (!filteredData) {
        console.warn("No data found matching the filter criteria");
      }
      await assert.assertIsTruthy(filteredData, "Expected filtered data to be truthy");
    });

    /**
     * Test to create a new message using POST API and conversation ID.
     * Verifies successful creation with status code 201.
     */
    test("HGPT 1517 - Message API - Verify messages using post api to create new message using conversation id", async ({
      messagesClient,
      assert,
    }) => {
      console.log("Post Message API...");
      const messageData = {
        text: "What is the shape of the Earth?",
        conversationId: firstConvoId,
      };
      const response = await messagesClient.createNewMessage(messageData);
      await assert.assertEquals(201, response.status, "Expected response status to be 201");
    });

    /**
     * Test to verify handling of invalid conversation ID during message creation.
     * Expects a 404 error response.
     */
    test("HGPT 2548 - Message API - Check 404 error for create new message using conversation id", async ({
      messagesClient,
      assert,
    }) => {
      console.log("Post Message API...");
      const messageData = {
        text: "What is the shape of the Earth?",
        conversationId: "1000",
      };
      const response = await messagesClient.createNewErrorMessage(messageData);
      await assert.assertEquals(404, response.status, "Expected response status to be 200");
    });

    /**
     * End-to-end test:
     * - Get messages
     * - Extract and validate message ID
     * - Delete message using ID
     * - Validate error messages from invalid usage
     */
    test("HGPT 1518,1520,2546 - Message API - Get message ID, validate the text and delete the message ID and verify error message", async ({
      messagesClient,
      assert,
    }) => {
      console.log("Get Message API...");

      const MessIdToSearch = ["messageId"];

      messageByIdResponse = await messagesClient.getMessage(firstConvoId);
      await assert.assertEquals(200, messageByIdResponse.status, "Expected response status to be 200");

      const messageData = messageByIdResponse.data;
      console.log("Message Data --", messageData);

      const firstMessageId = findMessageIDInArray(messageData, MessIdToSearch);
      console.log("messageId filtered data -- ", firstMessageId);

      if (!firstMessageId) {
        console.warn("No data found matching the filter criteria");
      }
      await assert.assertIsTruthy(firstMessageId, "Expected filtered data to be truthy");

      messageByIdResponse = await messagesClient.getConvMessID(firstConvoId, firstMessageId);
      await assert.assertEquals(200, messageByIdResponse.status, "Expected response status to be 200");

      const messageText = messageByIdResponse.data;
      console.log("Message text from Message ID --", messageText);

      const filteredData = findMessageArrayContaining(messageData, keyword, keysToSearch);
      console.log("what is filteredData? ", filteredData);
      if (!filteredData) {
        console.warn("No data found matching the filter criteria");
      }
      await assert.assertIsTruthy(filteredData, "Expected filtered data to be truthy");

      deleteMessageByIdResponse = await messagesClient.deleteMessID(firstConvoId, firstMessageId);
      await assert.assertEquals(204, deleteMessageByIdResponse.status, "Expected response No data found to be 204 ");

      postConvMessIDError = await messagesClient.postConvMessID(firstConvoId, firstMessageId);
      await assert.assertEquals(404, postConvMessIDError.status, "Expected response No data found to be 404 ");
    });
  }
);
