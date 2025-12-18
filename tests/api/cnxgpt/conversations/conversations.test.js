import { test, expect } from "../../../../fixtures/api.fixture";

//const randomNum = Math.floor(Math.random() * 1000);
//const assistantName = `API-Assistant${randomNum}`;
//let assistantId; // Store the assistant ID for cleanup
let firstConvoId;
test.describe("Assistants API - assistant conversations", { tag: ["@api", "@api-conversations"] }, () => {
  test.beforeEach(async ({ conversationsClient }) => {
    const response = await conversationsClient.getConversations();
    expect(response.status).toBe(200);

    if (!response.data.conversations || response.data.conversations.length === 0) {
      console.log("No conversations found, skipping test setup.");
      return;
    }

    const conversationsResponse = response.data.conversations[0];
    firstConvoId = conversationsResponse.conversationId;
    console.log("Id to fetch", firstConvoId);
    await conversationsClient.validateConversationsSchema(conversationsResponse);
  });

  test(
    "Assistants API - get assistant by id",
    { tag: ["@api", "@api-conversations"] },
    async ({ conversationsClient }) => {
      console.log("Fetching assistant conversations...");
      const conversationByIdResponse = await conversationsClient.getConversationById(firstConvoId);
      expect(conversationByIdResponse.status).toBe(200);

      await conversationsClient.validateConversationByIdSchema(conversationByIdResponse);
    }
  );

  test(
    "Assistants API - Verify get assistant id 404 status code",
    { tag: ["@api", "@api-conversations"] },
    async ({ conversationsClient }) => {
      console.log("Fetching assistant conversations...");
      const conversationByIdResponse = await conversationsClient.getConversationById(123);
      expect(conversationByIdResponse.status).toBe(404);
    }
  );
});
