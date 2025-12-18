import { test } from "../../../../fixtures/api.fixture";

test.describe("IXHS-1591 - get user info", { tag: ["@api", "@user"] }, () => {
  test("should return user info", async ({ userClient, assert }) => {
    const response = await userClient.getUserInfo();
    await assert.assertEquals(200, response.status, "get user status should be 200");
    userClient.validateUserSchema(response.data);
  });
});
