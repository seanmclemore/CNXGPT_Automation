import { test, expect } from "../../../../fixtures/api.fixture";
import { findMessageContaining } from "../../../../utils/chat-parser";

test.describe("Assistants API - chat with assistant", { tag: ["@api", "@api-assistants"] }, () => {
  let conversationId;

  test.beforeEach(async ({ assistantClient, assert }) => {
    const messageData = {
      text: "hello",
      assistant_id: "asst_xQQAXZtPzvoRixOc5nKB9DTr",
    };

    const response = await assistantClient.chatWithAssistant(messageData);
    expect(response.status).toBe(200);
    const chatData = response.data;
    console.log("validate chatData --", chatData);
    const firstEvent = findMessageContaining(chatData, "Hello");
    await assert.assertIsTruthy(firstEvent, "Expected filtered data to be truthy");
    conversationId = firstEvent ? firstEvent.conversationId : null;
    await assert.assertIsTruthy(conversationId, "Conversation ID should be defined"); // ensure we have a valid ID
  });

  test("Generate conversation title", async ({ conversationsClient, assert }) => {
    const response = await conversationsClient.generateConversationTitle(conversationId);
    await assert.assertEquals(200, response.status, "Expected response status to be 200");
  });

  test("Math operations", async ({ assistantClient, assert }) => {
    const messageData = {
      text: "Calculate 23 + 45",
      assistant_id: "asst_xQQAXZtPzvoRixOc5nKB9DTr",
    };
    const response = await assistantClient.chatWithAssistant(messageData);
    await assert.assertEquals(200, response.status, "Expected response status to be 200");

    const chatData = response.data;
    // Assuming the response includes a calculation result as a text string
    console.log("validate chatData --", chatData);
    const filteredData = findMessageContaining(chatData, "68");
    await assert.assertIsTruthy(filteredData, "Expected filtered data to be truthy");
  });

  test("Analyse Data", async ({ assistantClient, assert }) => {
    const messageData = {
      text: 'type:{"analysis": "positive", "confidence": 0.95} extract value of confidence',
      assistant_id: "asst_xQQAXZtPzvoRixOc5nKB9DTr",
    };
    const response = await assistantClient.chatWithAssistant(messageData);
    await assert.assertEquals(200, response.status, "Expected response status to be 200");

    const chatData = response.data;

    const filteredData = findMessageContaining(chatData, "0.95");
    await assert.assertIsTruthy(filteredData, "Expected filtered data to be truthy");
  });

  test("Run code", async ({ assistantClient, assert }) => {
    const messageData = {
      text: "Give the output of console.log(2 + 3)",
      assistant_id: "asst_xQQAXZtPzvoRixOc5nKB9DTr",
    };
    const response = await assistantClient.chatWithAssistant(messageData);
    await assert.assertEquals(200, response.status, "Expected response status to be 200");

    const chatData = response.data;

    const filteredData = findMessageContaining(chatData, "5");
    await assert.assertIsTruthy(filteredData, "Expected filtered data to be truthy"); // Check that calculation result is present
  });

  test("Translation", async ({ assistantClient, assert }) => {
    const messageData = {
      text: 'Translate "Good morning" from English to Russian and verify.',
      assistant_id: "asst_xQQAXZtPzvoRixOc5nKB9DTr",
    };
    const response = await assistantClient.chatWithAssistant(messageData);
    await assert.assertEquals(200, response.status, "Expected response status to be 200");

    const chatData = response.data;

    // Assuming the response includes a calculation result as a text string
    const filteredData = findMessageContaining(chatData, "Доброе утро");
    await assert.assertIsTruthy(filteredData, "Expected filtered data to be truthy"); // Check that calculation result is present
  });

  test("Online Search", async ({ assistantClient, assert }) => {
    const messageData = {
      text: "What is the weather in India?",
      assistant_id: "asst_xQQAXZtPzvoRixOc5nKB9DTr",
    };
    const response = await assistantClient.chatWithAssistant(messageData);
    await assert.assertEquals(200, response.status, "Expected response status to be 200");

    const chatData = response.data;

    // Assuming the response includes a calculation result as a text string
    const filteredData = findMessageContaining(chatData, "India");
    await assert.assertIsTruthy(filteredData, "Expected filtered data to be truthy"); // Check that calculation result is present
  });
});
