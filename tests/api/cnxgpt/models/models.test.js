import { test } from "../../../../fixtures/api.fixture";

test.describe("IXHS-1521 -  Models API - Get list of models", { tag: ["@api", "@api-models"] }, () => {
  test("should return 200 and a list of models", async ({ modelsClient, assert }) => {
    const response = await modelsClient.getModels();
    console.log("Models List:", response.data);
    await assert.assertEquals(200, response.status, "Expected response status to be 200");
    modelsClient.validateModelsSchema(response.data);
  });
});
