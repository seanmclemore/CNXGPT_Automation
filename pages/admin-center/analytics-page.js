export class AnalyticsPage {
  constructor(page) {
    this.page = page;

    this.pageTitle = page.locator("h1.analytics-title");

    this.teamSummaryExportBtn = page.getByTestId("analytics-users-section-team-summary-download");
  }
}
