import { expect } from "@playwright/test";

/**
 * Represents the QuickEdit admin utility page (/quickedit).
 * Accessible only to SuperAdmin users; provides maintenance operations
 * such as syncing team member counts.
 */
export class QuickEditPage {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {string} adminURL - Base URL of the Admin Center
   */
  constructor(page, adminURL) {
    this.page = page;
    this.adminURL = adminURL;
    this.setPage(page);
  }

  /**
   * Binds locators for the QuickEdit page.
   * @param {import('@playwright/test').Page} page
   */
  setPage(page) {
    this.page = page;
    this.dataSyncTabButton = page.getByRole("button", { name: /Data Sync/i });
    this.syncMembersCountButton = page.getByRole("button", { name: /Sync Members Count/i });
  }

  /**
   * Navigates to the QuickEdit page.
   */
  async navigateTo() {
    await this.page.goto(`${this.adminURL}/quickedit`);
    console.log("Navigated to QuickEdit page");
  }

  /**
   * Clicks the "Data Sync + Clean-up" tab to make it active.
   * The Sync Members Count button lives in this tab; the page loads on the
   * QuickEdit tab by default (ActiveTab = AvailableTabs.QuickEdit).
   *
   * The tab header only renders after Blazor's OnInitializedAsync completes and
   * sets UserRole = "OrgAdmin" via CheckOrgAdminStatusAsync. This involves DB queries
   * and auth checks, so 30s is needed to cover slow QA initialization.
   */
  async clickDataSyncTab() {
    await this.dataSyncTabButton.waitFor({ state: "visible", timeout: 30000 });
    await this.dataSyncTabButton.click();
    console.log("Clicked Data Sync + Clean-up tab");
  }

  /**
   * Navigates to the Data Sync tab, waits for the Sync Members Count button to be
   * visible and enabled, then clicks it to start the sync operation.
   */
  async clickSyncMembersCount() {
    await this.clickDataSyncTab();
    await this.syncMembersCountButton.waitFor({ state: "visible", timeout: 15000 });
    await expect(this.syncMembersCountButton).toBeEnabled();
    await this.syncMembersCountButton.click();
    console.log("Clicked Sync Members Count button");
  }

  /**
   * Waits for the sync operation to complete.
   * During sync the button is disabled; it re-enables when teamMemberCountLoader resets.
   *
   * @param {number} [syncTimeout=60000] - Max ms to wait for sync completion
   */
  async waitForSyncToComplete(syncTimeout = 60000) {
    await expect(this.syncMembersCountButton).toBeDisabled({ timeout: 5000 });
    console.log("Button is disabled — sync in progress");
    await expect(this.syncMembersCountButton).toBeEnabled({ timeout: syncTimeout });
    console.log("Sync Members Count completed — button re-enabled");
  }
}
