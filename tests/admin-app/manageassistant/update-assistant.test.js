import { test } from "../../../fixtures/admin-center.fixture";

// Helper to generate random string
function generateRandomString(length = 8) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

test.describe(
  "Manage Assistant functionality",
  { tag: ["@feature=adminCenter-manage-assistants", "@adminCenterRegression"] },
  () => {
    let assistantName;

    test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel, manageAssistantPage, assert }) => {
      await test.step("Login", async () => {
        await adminCenterLoginPage.navigateToAdminLogin();
      });

      await test.step("Open Manage Assistant page", async () => {
        await adminCenterLeftPanel.clickOnManageAssistantMenu();
      });

      await test.step("Search and capture first assistant", async () => {
        await manageAssistantPage.searchAssistant("test");
        assistantName = await manageAssistantPage.getFirstAssistantName();
        await assert.assertTrue(!!assistantName, "Assistant name should exist");
      });
    });

    test.afterEach(async ({ adminTab }) => {
      await adminTab.close();
    });

    test("IXHS-451-456: Update existing assistant using manage assistant page", async ({ manageAssistantPage }) => {
      const updatedDescription = "desc_" + generateRandomString(6);
      const updatedInstruction = "instr_" + generateRandomString(8);

      await test.step("Update assistant", async () => {
        await manageAssistantPage.updateAssistant(assistantName, updatedDescription, updatedInstruction);
      });

      await test.step("Verify updated fields", async () => {
        await manageAssistantPage.verifyAssistantFields(assistantName, updatedDescription, updatedInstruction);
      });
    });

    test("IXHS-3400: Owners field should not remove middle characters on fast typing", async ({
      manageAssistantPage,
      assert,
    }) => {
      const result = await manageAssistantPage.testFastTyping(assistantName, "#owners", "abcdefghijklmnop");

      await assert.assertEquals(
        result.actual,
        result.expected,
        "Owners input should keep all characters while typing fast"
      );
    });

    test("IXHS-3401: Instructions field jumps to bottom when typing fast", async ({ manageAssistantPage, assert }) => {
      const result = await manageAssistantPage.testFastTyping(assistantName, "#instructions", "abcdefghijklmnop");
      await assert.assertEquals(
        result.actual,
        result.expected,
        "Instructions field should retain all typed characters without jumping"
      );
    });
    test("IXHS-3377: Verify all fields populated in edit modal for first assistant", async ({
      manageAssistantPage,
    }) => {
      await test.step("Verify non-empty fields", async () => {
        await manageAssistantPage.verifyAssistantFieldsNotEmpty(assistantName);
      });
    });
  }
);
