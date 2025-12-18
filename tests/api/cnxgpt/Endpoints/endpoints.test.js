import { test } from "../../../../fixtures/api.fixture";

test.describe("IXHS - 1513 - Endpoints API", { tag: ["@api", "@api-endpoints"] }, () => {
  test("should return 200 and a valid JSON list of endpoints", async ({ endpointsClient, assert }) => {
    const response = await endpointsClient.getEndpoints();

    // Check status code
    console.log("Endpoints List:", response.data);
    await assert.assertEquals(200, response.status, "Expected status code to be 200");
    endpointsClient.validateEndpointsSchema(response.data);
  });
});
