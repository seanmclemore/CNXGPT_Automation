import { test } from "../../../fixtures/admin-center.fixture";

test.describe("Manage Assistants Page Pagination Tests", () => {
  test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
    await test.step("Login", async () => {
      await adminCenterLoginPage.navigateToAdminLogin();
    });

    await test.step("Open Manage Assistant page", async () => {
      await adminCenterLeftPanel.clickOnManageAssistantMenu();
    });
  });

  test("should navigate to the next page", async ({ manageAssistantPage, assert }) => {
    await test.step("Go to next page", async () => {
      await manageAssistantPage.nextPage();
    });

    await test.step("Verify current page is 2", async () => {
      const currentPage = await manageAssistantPage.getCurrentPageNumber();
      await assert.assertEquals(currentPage, 2, "Current page should be 2");
    });
  });

  test("should navigate to the first page", async ({ manageAssistantPage, assert }) => {
    await test.step("Go to page 2 first", async () => {
      await manageAssistantPage.goToPage(2);
    });

    await test.step("Go to first page", async () => {
      await manageAssistantPage.goToFirstPage();
    });

    await test.step("Verify current page is 1", async () => {
      const currentPage = await manageAssistantPage.getCurrentPageNumber();
      await assert.assertEquals(currentPage, 1, "Current page should be 1");
    });
  });

  test("should go to a specific page using input", async ({ manageAssistantPage, assert }) => {
    await test.step("Go to page 3", async () => {
      await manageAssistantPage.goToPage(3);
    });

    await test.step("Verify current page is 3", async () => {
      const currentPage = await manageAssistantPage.getCurrentPageNumber();
      await assert.assertEquals(currentPage, 3, "Current page should be 3");
    });
  });

  test("should change items per page", async ({ manageAssistantPage, assert }) => {
    await test.step("Change items per page to 5", async () => {
      await manageAssistantPage.changeItemsPerPage(5);
    });

    await test.step("Verify items per page is 5", async () => {
      const rowCount = await manageAssistantPage.getCurrentRowCount();
      await assert.assertEquals(rowCount, 5, "Row count should match items per page");
    });
  });
});
