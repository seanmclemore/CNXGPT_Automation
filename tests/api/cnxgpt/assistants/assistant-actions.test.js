import { test, expect } from "../../../../fixtures/api.fixture";

test.describe("Assistants API - Action Endpoint", { tag: ["@api", "@api-assistants"] }, () => {
  test("should return 200 status code for GET action with query parameters", async ({ assistantClient }) => {
    const params = { endpoint: "assistants" };
    const response = await assistantClient.getAssistantActions(params);
    expect(response.status).toBe(200);
  });
});
