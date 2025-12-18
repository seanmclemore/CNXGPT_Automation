import { test } from "../../../../fixtures/api.fixture";

test.describe("Assistants API", { tag: ["@api", "@api-assistants"] }, () => {
  test(`should list all assistants - iteration`, async ({ assistantClient, assert }) => {
    const startTime = performance.now();
    const assistants = await assistantClient.listAssistants();
    const endTime = performance.now();
    const responseTime = endTime - startTime;

    console.log(`Test response time: ${responseTime}ms`);

    const firstAssistant = assistants.data.data[0];
    console.log(`Test response firstAssistant: ${firstAssistant}`);
    await assert.assertIsArray(assistants.data.data);
    await assert.assertArrayLengthGreaterThan(assistants.data.data, 0);

    // Basic properties
    await assert.assertHasProperty(firstAssistant, "id");
    await assert.assertHasProperty(firstAssistant, "name");
    await assert.assertHasProperty(firstAssistant, "description");
    await assert.assertHasProperty(firstAssistant, "createdAt");
    await assert.assertHasProperty(firstAssistant, "model");
    await assert.assertHasProperty(firstAssistant, "instructions");

    // Tool related properties
    await assert.assertHasProperty(firstAssistant, "tools");
    await assert.assertHasProperty(firstAssistant, "tool_resources");

    // Model parameters
    await assert.assertHasProperty(firstAssistant, "top_p");
    await assert.assertHasProperty(firstAssistant, "temperature");

    // Metadata
    await assert.assertHasProperty(firstAssistant, "metadata");
    await assert.assertHasProperty(firstAssistant.metadata, "category");
    await assert.assertHasProperty(firstAssistant.metadata, "author");
    await assert.assertHasProperty(firstAssistant.metadata, "endpoint", "assistants");

    // Verify response time
    await assert.assertNumberLessThan(responseTime, 5000);
  });
});
