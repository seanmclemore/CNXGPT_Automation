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
});
