import { test, expect } from "../../../fixtures/api.fixture";

test.describe("Assistants API", { tag: ["@api", "@api-assistants"] }, () => {
  test(`should list all assistants - iteration`, async ({ assistantClient }) => {
    const startTime = performance.now();
    const assistants = await assistantClient.listAssistants();
    const endTime = performance.now();
    const responseTime = endTime - startTime;

    console.log(`Test response time: ${responseTime}ms`);

    // Verify response structure
    expect(assistants).toHaveProperty("data");
    expect(Array.isArray(assistants.data.data)).toBeTruthy();
    expect(assistants.data.data.length).toBeGreaterThan(0);

    const firstAssistant = assistants.data.data[0];

    // Basic properties
    expect(firstAssistant).toHaveProperty("id");
    expect(firstAssistant).toHaveProperty("object", "assistant");
    expect(firstAssistant).toHaveProperty("name");
    expect(firstAssistant).toHaveProperty("description");
    expect(firstAssistant).toHaveProperty("created_at");
    expect(firstAssistant).toHaveProperty("model");
    expect(firstAssistant).toHaveProperty("instructions");

    // Tool related properties
    expect(firstAssistant).toHaveProperty("tools");
    expect(Array.isArray(firstAssistant.tools)).toBeTruthy();
    expect(firstAssistant).toHaveProperty("tool_resources");
    expect(typeof firstAssistant.tool_resources).toBe("object");

    // Model parameters
    expect(firstAssistant).toHaveProperty("top_p");
    expect(firstAssistant).toHaveProperty("temperature");
    expect(firstAssistant).toHaveProperty("reasoning_effort");
    expect(firstAssistant).toHaveProperty("response_format");

    // Metadata
    expect(firstAssistant).toHaveProperty("metadata");
    expect(firstAssistant.metadata).toHaveProperty("category");
    expect(firstAssistant.metadata).toHaveProperty("author");
    expect(firstAssistant.metadata).toHaveProperty("endpoint", "assistants");

    // Verify response time
    expect(responseTime).toBeLessThan(5000);
  });
});
