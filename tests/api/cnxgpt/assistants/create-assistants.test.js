import { test, expect } from "../../../../fixtures/api.fixture";

const randomNum = Math.floor(Math.random() * 1000000);
const assistantName = `API-Assistant${randomNum}`;
let assistantId; // Store the assistant ID for cleanup

test.describe("Assistants API - Create private assistant", { tag: ["@api-local", "@api-assistants"] }, () => {
  test.beforeEach(async ({ assistantClient }) => {
    console.log("Creating an assistant before each test...");

    const assistantData = {
      name: assistantName,
      description: "test",
      instructions: "test",
      model: "gpt-4o",
    };

    const response = await assistantClient.createAssistant(assistantData);
    expect(response.status).toBe(201);

    assistantId = response.data.id;
    console.log(`Created Assistant ID: ${assistantId}`);
  });

  test.afterEach(async ({ assistantClient }) => {
    if (assistantId) {
      console.log(`Deleting assistant with ID: ${assistantId}`);
      const deleteResponse = await assistantClient.deleteAssistant(assistantId);
      expect(deleteResponse.status).toBe(200);
    }
  });

  test("Fetch assistant details", async ({ assistantClient }) => {
    console.log("Fetching assistant details...");
    const getByIdResponse = await assistantClient.getNonRejectedTeamsForAssistant(assistantId);
    expect(getByIdResponse.status).toBe(200);
    await assistantClient.validateAssistantFetchSchema(getByIdResponse.data);
  });

  test("Assistants API: Validate 404 status code", async ({ assistantClient }) => {
    const getByIdResponse = await assistantClient.getNonRejectedTeamsForAssistant("invalid_id");
    expect(getByIdResponse.status).toBe(404);
  });
  test("Assistants API: Validate assistants/v2 400 status code", async ({ assistantClient }) => {
    const assistantData = {
      name: assistantName,
      model: "gpt-4o",
    };

    const response = await assistantClient.createAssistant(assistantData);
    expect(response.status).toBe(400);
  });
});
