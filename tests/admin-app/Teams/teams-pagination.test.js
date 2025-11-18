import { test } from "../../../fixtures/admin-center.fixture";

/**
 * Tests for pagination functionality on the Teams page
 */
test.describe("Teams Page Pagination Tests", () => {
  test.beforeEach(async ({ adminCenterLoginPage }) => {
    // Navigate to Teams page via the left panel
    await adminCenterLoginPage.navigateToAdminLogin();
  });

  test("IXHS-538: should navigate to the next page", async ({ adminCenterTeamPage, assert }) => {
    await adminCenterTeamPage.nextPage();
    const currentPage = await adminCenterTeamPage.getCurrentPageNumber();
    await assert.assertEquals(currentPage, 2, "Current page should be 2");
  });

  test("IXHS-2660: should navigate to the previous page", async ({ adminCenterTeamPage, assert }) => {
    await adminCenterTeamPage.goToPage(2); // go to page 2 first
    await adminCenterTeamPage.prevPage();
    const currentPage = await adminCenterTeamPage.getCurrentPageNumber();
    await assert.assertEquals(currentPage, 1, "Current page should be 1");
  });

  test("IXHS-3386: should navigate to the first page", async ({ adminCenterTeamPage, assert }) => {
    await adminCenterTeamPage.goToPage(2); // start on page 2
    await adminCenterTeamPage.goToFirstPage();
    const currentPage = await adminCenterTeamPage.getCurrentPageNumber();
    await assert.assertEquals(currentPage, 1, "Current page should be 1");
  });

  test("IXHS-3387: should navigate to the last page", async ({ adminCenterTeamPage, assert }) => {
    await adminCenterTeamPage.goToLastPage();
    const currentPage = await adminCenterTeamPage.getCurrentPageNumber();
    const totalPages = await adminCenterTeamPage.getTotalPages();
    await assert.assertEquals(currentPage, totalPages, "Current page should equal total pages");
  });

  test("IXHS-3388: should go to a specific page using input", async ({ adminCenterTeamPage, assert }) => {
    await adminCenterTeamPage.goToPage(2);
    const currentPage = await adminCenterTeamPage.getCurrentPageNumber();
    await assert.assertEquals(currentPage, 2, "Current page should be 2");
  });

  test("IXHS-3389: should change items per page", async ({ adminCenterTeamPage, assert }) => {
    await adminCenterTeamPage.changeItemsPerPage(10);
    const itemsPerPage = await adminCenterTeamPage.getItemsPerPage();
    await assert.assertEquals(itemsPerPage, 10, "Row count should match items per page");
  });
});
