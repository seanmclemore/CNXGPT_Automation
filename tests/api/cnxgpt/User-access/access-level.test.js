import { test, expect } from "../../../../fixtures/api.fixture";

test.describe("Access API - User Access Level", { tag: ["@api", "@api-access"] }, () => {
  test("should return correct access level for a valid user", async ({ accessLevelClient }) => {
    const response = await accessLevelClient.getUserAccessLevel();
    expect(response.status).toBe(200);
    expect(response.data).toHaveProperty("accessLevel");
  });
});
