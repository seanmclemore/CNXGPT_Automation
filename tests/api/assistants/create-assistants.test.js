import { test, expect } from "../../../fixtures/api.fixture";
const randomNum = Math.floor(Math.random() * 1000);
const assistantName = `API-Assistant${randomNum}`;

test.describe("Assistants API - Create private assistant", { tag: ["@api", "@api-assistants"] }, () => {
  test("Create new assistant", async ({ assistantClient }) => {
    const assistantData = {
      name: assistantName,
      description: "test",
      instructions: "test",
      model: "gpt-4o",
    };
    const response = await assistantClient.createAssistant(assistantData);
    const assistantId = response.data.id;
    console.log(`Created Assistant ID: ${assistantId}`);

    if (response.status === 201) {
      const getByIdResponse = await assistantClient.getNonRejectedTeamsForAssistant(assistantId);
      expect(getByIdResponse.status).toBe(200);
      await assistantClient.validateAssistantFetchSchema(getByIdResponse.data);
      const deleteResponse = await assistantClient.deleteAssistant(assistantId);
      expect(deleteResponse.status).toBe(200);
    } else if (response.status === 400) {
      console.log("Assistant alrready created");
      throw new Error("Assistant alrready created");
    }
  });

  test.skip("BUG IXHS-1827: Assistants API: Validate 400 status code", async ({ assistantClient }) => {
    const getByIdResponse = await assistantClient.getNonRejectedTeamsForAssistant("any_id");
    expect(getByIdResponse.status).toBe(400);
  });
});
