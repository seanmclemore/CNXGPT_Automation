import { waitForLoader } from "../../utils/admin-center-helper";

/**
 * Represents the Feedback Dashboard page in AdminCenter.
 * Provides methods to interact with the feedback reporting table, filters, and export.
 */
export class FeedbackDashboardPage {
  constructor(page) {
    this.page = page;
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;

    // Page title
    this.pageTitle = page.locator(".pageTitle", { hasText: "Feedback Dashboard" });

    // Filter dropdowns
    this.timeRangeDropdown = page.locator(".feedback-filter-bar select.form-select").first();
    // this.timeRangeDropdown = page.locator("select, [role='combobox']").first();
    this.feedbackTypeDropdown = page.locator(".feedback-filter-bar select.form-select").nth(1);
    this.dateGroupDropdown = page.locator(".feedback-filter-bar select.form-select").nth(2);

    // this.feedbackTypeDropdown = page.locator("select, [role='combobox']").nth(1);
    // this.dateGroupDropdown = page.locator("select, [role='combobox']").nth(2);
    this.assistantFilterInput = page.getByPlaceholder("Filter by Assistant");

    // Export button
    this.exportExcelBtn = page.getByTestId("feedback-report-export-btn");
    // this.exportExcelBtn = page.locator('button:has(svg), button[title="Export"]').first();

    // Feedback table
    this.feedbackTable = page.locator("table").first();
    this.tableHeaders = this.feedbackTable.locator("th");
    this.tableRows = this.feedbackTable.locator("tbody tr");

    // Table column values (for first row)
    this.firstRowDate = this.tableRows.first().locator("td").nth(0);
    this.firstRowAssistant = this.tableRows.first().locator("td").nth(1);
    this.firstRowRating = this.tableRows.first().locator("td").nth(2);
    this.firstRowReasonCodes = this.tableRows.first().locator("td").nth(3);
    this.firstRowComment = this.tableRows.first().locator("td").nth(4);
    this.firstRowUser = this.tableRows.first().locator("td").nth(5);

    // Pagination
    this.paginationInfo = page.locator("text=/\\d+ - \\d+ of \\d+ items/");
    this.paginationNext = page.locator('button[aria-label="Next page"], nav button:has(svg) >> nth=2');
    this.paginationPrev = page.locator('button[aria-label="Previous page"], nav button:has(svg) >> nth=1');

    // Chart
    this.feedbackChart = page.locator("text=Feedback Volume Over Time").locator("..");

    // Rating badges
    this.positiveBadges = page.locator('td span:has-text("Positive"), td .bg-teal-100, td .text-teal-800');
    this.negativeBadges = page.locator('td span:has-text("Negative"), td .bg-red-100, td .text-red-800');
  }

  /**
   * Waits for the dashboard to fully load.
   */
  async waitForDashboardLoad() {
    await this.pageTitle.waitFor({ state: "visible", timeout: 15000 });
    await waitForLoader(this.page);
    console.log("Feedback Dashboard loaded");
  }

  /**
   * Selects a time range filter option.
   * @param {"Last 7 Days"|"Last 30 Days"|"Last 90 Days"} option
   */
  async selectTimeRange(option) {
    await this.timeRangeDropdown.click();

    await this.timeRangeDropdown.selectOption({ label: option });
    await waitForLoader(this.page);
    console.log(`Selected time range: ${option}`);

    // await this.page.locator(`[role="option"]:has-text("${option}"), option:has-text("${option}")`).click();
    // await waitForLoader(this.page);
    // console.log(`Selected time range: ${option}`);
  }

  /**
   * Selects a feedback type filter option.
   * @param {"All Feedback"|"Positive Only"|"Negative Only"} option
   */
  async selectFeedbackType(option) {
    await this.feedbackTypeDropdown.click();

    await this.feedbackTypeDropdown.selectOption({ label: option });
    await waitForLoader(this.page);
    console.log(`Selected feedback type: ${option}`);

    // await this.page.locator(`[role="option"]:has-text("${option}"), option:has-text("${option}")`).click();
    // await waitForLoader(this.page);
    // console.log(`Selected feedback type: ${option}`);
  }

  /**
   * Selects a date grouping option.
   * @param {"By Day"|"By Week"} option
   */
  async selectDateGrouping(option) {
    await this.dateGroupDropdown.click();
    await this.dateGroupDropdown.selectOption({ label: option });
    // await this.page.locator(`[role="option"]:has-text("${option}"), option:has-text("${option}")`).click();
    await waitForLoader(this.page);
    console.log(`Selected date grouping: ${option}`);
  }

  /**
   * Filters the table by assistant name.
   * @param {string} assistantName
   */
  async filterByAssistant(assistantName) {
    await this.assistantFilterInput.fill(assistantName);
    await this.page.keyboard.press("Enter");
    await waitForLoader(this.page);
    console.log(`Filtered by assistant: ${assistantName}`);
  }

  /**
   * Clicks the Export to Excel button and waits for the download.
   * @returns {Promise<import('@playwright/test').Download>} The download object
   */
  async exportToExcel() {
    const [download] = await Promise.all([
      this.page.waitForEvent("download", { timeout: 60000 }),
      this.exportExcelBtn.click(),
    ]);
    ``;

    // const [download] = await Promise.all([this.page.waitForEvent("download"), this.exportExcelBtn.click()]);
    console.log("Excel export downloaded:", download.suggestedFilename());
    return download;
  }

  /**
   * Gets the count of rows currently displayed in the table.
   * @returns {Promise<number>}
   */
  async getTableRowCount() {
    return await this.tableRows.count();
  }

  /**
   * Gets all rating badge texts from the table.
   * @returns {Promise<string[]>}
   */
  async getAllRatings() {
    const ratingCells = this.feedbackTable.locator("tbody tr td:nth-child(3) span");
    const count = await ratingCells.count();
    const ratings = [];
    for (let i = 0; i < count; i++) {
      ratings.push((await ratingCells.nth(i).textContent()).trim());
    }
    return ratings;
  }

  /**
   * Checks if the chart is visible on the page.
   * @returns {Promise<boolean>}
   */
  async isChartVisible() {
    try {
      await this.feedbackChart.waitFor({ state: "visible", timeout: 10000 });
      return true;
    } catch {
      return false;
    }
  }
}
