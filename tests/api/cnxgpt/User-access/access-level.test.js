import { test, expect } from "../../../../fixtures/api.fixture";

test.describe("Access API - User Access Level", { tag: ["@api", "@api-access"] }, () => {
  test("should return correct access level for a valid user", async ({ accessLevelClient }) => {
    const userId = process.env.USER_ID;
    const response = await accessLevelClient.getUserAccessLevel(userId);
    expect(response.status).toBe(200);
    expect(response.data).toHaveProperty("accessLevel");
  });
});
