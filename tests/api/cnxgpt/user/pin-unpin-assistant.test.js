import { test } from "../../../../fixtures/api.fixture";

test.describe("IXHS-1602 -2470: pin and unpin assistant", { tag: ["@api", "@user"] }, () => {
  const pinnedAssistantId = "asst_JsSx8Ks4M039ArNhencJyYio";

  test.beforeEach(async ({ userClient, assert }) => {
    // Always start clean
    await userClient.unpinAssistant(pinnedAssistantId);

    const response = await userClient.pinAssistant(pinnedAssistantId);
    await assert.assertEquals(200, response.status, "pin assistant status should be 200");

    await assert.assertMatchesRegex(
      response.data.message,
      /User updated successfully|updated/,
      "Confirmation message not shown in the response"
    );
  });

  test("IXHS-2571: Try to pin assistant already pinned and verify it returns 400", async ({ userClient, assert }) => {
    const response = await userClient.pinAssistant(pinnedAssistantId);
    await assert.assertEquals(400, response.status, "pin assistant status should be 400");

    await assert.assertMatchesRegex(
      response.data.message,
      /Assistant already pinned|already/,
      "Confirmation message not shown in the response"
    );
  });
});
