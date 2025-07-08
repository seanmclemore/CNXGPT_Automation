import { test, expect } from "../../../fixtures/api.fixture";

test.describe("Assistants API - chat with assistant", { tag: ["@api", "@api-assistants"] }, () => {
  let conversationId;

  test.beforeEach(async ({ assistantClient }) => {
    const messageData = {
      text: "hello",
      assistant_id: "asst_xQQAXZtPzvoRixOc5nKB9DTr",
    };

    const response = await assistantClient.chatWithAssistant(messageData);
    expect(response.status).toBe(200);
    const chatData = response.data;
    const filteredData = chatData.filter((item) => item && item.includes("Hello"));
    const firstEvent = filteredData.length > 0 ? JSON.parse(filteredData[0]) : null;
    conversationId = firstEvent ? firstEvent.conversationId : null;
    expect(conversationId).toBeTruthy(); // ensure we have a valid ID
  });

  test.afterEach(async ({ conversationsClient }) => {
    if (conversationId) {
      const deleteResponse = await conversationsClient.deleteConversationById(conversationId);
      expect(deleteResponse.status).toBe(201);
    }
  });

  test("Generate conversation title", async ({ conversationsClient }) => {
    const response = await conversationsClient.generateConversationTitle(conversationId);
    expect(response.status).toBe(200);
  });

  test.only("Math operations", async ({ assistantClient }) => {
    const messageData = {
      text: "Calculate 23 + 45",
      assistant_id: "asst_xQQAXZtPzvoRixOc5nKB9DTr",
    };

    const response = await assistantClient.chatWithAssistant(messageData);
    expect(response.status).toBe(200);

    const chatData = response.data;
    // Assuming the response includes a calculation result as a text string
    const filteredData = chatData.filter((item) => item && item.includes("68"));
    expect(filteredData.length).toBeGreaterThan(0); // Check that calculation result is present
  });

  test("Analyse Data", async ({ assistantClient }) => {
    const messageData = {
      text: 'type:{"analysis": "positive", "confidence": 0.95} extract value of confidence',
      assistant_id: "asst_xQQAXZtPzvoRixOc5nKB9DTr",
    };
    const response = await assistantClient.chatWithAssistant(messageData);
    expect(response.status).toBe(200);

    const chatData = response.data;

    const filteredData = chatData.filter((item) => item && item.includes("0.95"));
    expect(filteredData.length).toBeGreaterThan(0); // Check that calculation result is present
  });

  test("Run code", async ({ assistantClient }) => {
    const messageData = {
      text: "Give the output of console.log(2 + 3)",
      assistant_id: "asst_xQQAXZtPzvoRixOc5nKB9DTr",
    };
    const response = await assistantClient.chatWithAssistant(messageData);
    expect(response.status).toBe(200);

    const chatData = response.data;

    const filteredData = chatData.filter((item) => item && item.includes("5"));
    expect(filteredData.length).toBeGreaterThan(0); // Check that calculation result is present
  });

  test("Translation", async ({ assistantClient }) => {
    const messageData = {
      text: 'Translate "Good morning" from English to Russian and verify.',
      assistant_id: "asst_xQQAXZtPzvoRixOc5nKB9DTr",
    };
    const response = await assistantClient.chatWithAssistant(messageData);
    expect(response.status).toBe(200);

    const chatData = response.data;

    // Assuming the response includes a calculation result as a text string
    const filteredData = chatData.filter((item) => item && item.includes("Доброе утро"));
    expect(filteredData.length).toBeGreaterThan(0); // Check that calculation result is present
  });

  test("Online Search", async ({ assistantClient }) => {
    const messageData = {
      text: "What is the weather in India?",
      assistant_id: "asst_xQQAXZtPzvoRixOc5nKB9DTr",
    };
    const response = await assistantClient.chatWithAssistant(messageData);
    expect(response.status).toBe(200);

    const chatData = response.data;

    // Assuming the response includes a calculation result as a text string
    const filteredData = chatData.filter((item) => item && item.includes("India"));
    expect(filteredData.length).toBeGreaterThan(0); // Check that calculation result is present
  });
});
