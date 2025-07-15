import { test, expect } from "../../../fixtures/api.fixture";

test.describe("Endpoints API", { tag: ["@api", "@api-endpoints"] }, () => {
  test("should return 200 and a list of endpoints", async ({ endpointsClient }) => {
    const response = await endpointsClient.getEndpoints();
    expect(response.status).toBe(200);
  });
});
