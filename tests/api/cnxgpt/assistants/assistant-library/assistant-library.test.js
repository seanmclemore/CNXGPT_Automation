import { test, expect } from "../../../../../fixtures/api.fixture";

test.describe("IXHS-2567: Assistants API - Action Endpoint", { tag: ["@api", "@api-assistants"] }, () => {
  test("Get assistant library should return 200 status code", async ({ assistantLibraryClient }) => {
    const params = { endpoint: "assistants" };
    const response = await assistantLibraryClient.getAssistantLibraryInfo(params);
    expect(response.status).toBe(200);
  });
});
