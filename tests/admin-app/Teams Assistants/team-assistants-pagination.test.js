import { test } from "../../../fixtures/admin-center.fixture";

/**
 * Tests for pagination functionality on the Team Assistants page
 */
test.describe("Team Assistants Page Pagination Tests", () => {
  test.beforeEach(async ({ adminCenterLoginPage, adminCenterLeftPanel }) => {
    await adminCenterLoginPage.navigateToAdminLogin();
    await adminCenterLeftPanel.clickOnTeamAssistantMenu();
  });

  test("IXHS-3394: should navigate to the next page", async ({ teamAssistantsPage, assert }) => {
    await teamAssistantsPage.nextPage();
    const currentPage = await teamAssistantsPage.getCurrentPageNumber();
    await assert.assertEquals(currentPage, 2, "Current page should be 2");
  });

  test("IXHS-3395: should navigate to the previous page", async ({ teamAssistantsPage, assert }) => {
    await teamAssistantsPage.goToPage(2);
    await teamAssistantsPage.prevPage();
    const currentPage = await teamAssistantsPage.getCurrentPageNumber();
    await assert.assertEquals(currentPage, 1, "Current page should be 1");
  });

  test("IXHS-3396: should navigate to the first page", async ({ teamAssistantsPage, assert }) => {
    await teamAssistantsPage.goToPage(2);
    await teamAssistantsPage.goToFirstPage();
    const currentPage = await teamAssistantsPage.getCurrentPageNumber();
    await assert.assertEquals(currentPage, 1, "Current page should be 1");
  });

  test("IXHS-3397: should navigate to the last page", async ({ teamAssistantsPage, assert }) => {
    await teamAssistantsPage.goToLastPage();
    const currentPage = await teamAssistantsPage.getCurrentPageNumber();
    const totalPages = await teamAssistantsPage.getTotalPages();
    await assert.assertEquals(currentPage, totalPages, "Current page should equal total pages");
  });

  test("IXHS-3398: should go to a specific page using input", async ({ teamAssistantsPage, assert }) => {
    await teamAssistantsPage.goToPage(2);
    const currentPage = await teamAssistantsPage.getCurrentPageNumber();
    await assert.assertEquals(currentPage, 2, "Current page should be 2");
  });

  test("IXHS-3399: should change items per page", async ({ teamAssistantsPage, assert }) => {
    await teamAssistantsPage.changeItemsPerPage(10);
    const itemsPerPage = await teamAssistantsPage.getItemsPerPage();
    await assert.assertEquals(itemsPerPage, 10, "Row count should match items per page");
  });
});
