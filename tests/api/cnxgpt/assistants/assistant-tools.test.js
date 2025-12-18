import { test, expect } from "../../../../fixtures/api.fixture";

test.describe("Assistants API - Tools Endpoint", { tag: ["@api", "@api-assistants"] }, () => {
  test("should return 200 status code for GET tools with query parameters", async ({ assistantClient }) => {
    const response = await assistantClient.getAssistantTools();
    expect(response.status).toBe(200);
    await assistantClient.validateAssistantsToolsSchema(response.data);
    expect(response.data.some((tool) => tool.name === "Browse Website")).toBe(true);
    expect(response.data.some((tool) => tool.name === "Search Online")).toBe(true);
    expect(response.data.some((tool) => tool.name === "Generate Images")).toBe(true);
    expect(response.data.some((tool) => tool.name === "Calculate Math")).toBe(true);
  });

  test.skip("BUG: https://concentrixgpo.atlassian.net/browse/IXHS-1782 should return 404 for an invalid endpoint", async ({
    assistantClient,
  }) => {
    const params = { endpoint: "invalid-endpoint" };
    const response = await assistantClient.getAssistantTools(params);

    expect(response.status).toBe(404);
  });
});
