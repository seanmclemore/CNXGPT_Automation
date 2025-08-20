import { GLOBAL_TIMEOUT } from "../config/test-setup.js";
export class AdminPanel {
  constructor(page, baseUrl) {
    this.page = page;
    this.baseUrl = baseUrl;
  }

  /**
   * Logs into the application using the provided credentials and navigates to a specific page.
   * Sensitive information like email and password is masked in the logs for security.
   *
   * @param {string} email - The user's email address.
   * @param {string} password - The user's password.
   * @param {string} pageName - The route or page name to navigate after login.
   *
   * @author Sean McLemore
   */
  async login(email, password, pageName) {
    const url = `${this.baseUrl}${pageName}`;
    console.log("Navigating to: " + url);
    await this.page.goto(url);

    console.log("Performing login without 2fa...");

    await this.page.locator("#signInName").fill(email);
    const maskedEmail = email.replace(/^(.{2}).+(@.+)$/, "$1***$2");
    console.log("✅ Typed email... " + maskedEmail);

    await this.page.locator("#continue").click();
    console.log("✅ Clicked on continue...");

    await this.page.locator("#password").fill(password);
    const maskedPassword = "*".repeat(Math.min(password.length, 8));
    console.log("✅ Typed password... " + maskedPassword);

    await this.page.locator("#next").click();
    console.log("✅ completed login process...");

    await this.page.waitForNavigation({
      timeout: GLOBAL_TIMEOUT,
      predicate: () => this.page.url().startsWith(url),
    });

    console.log("✅ page loaded");
  }

  /**
   * Navigates to the Teams page and waits for the "Add Team" button.
   *
   * @returns {Promise<import('playwright').Locator>} Locator for the "Add Team" button.
   * @author Sean McLemore
   */
  async goToTeamsPage() {
    //console.log("✅ CLicked on teams tab.");
    console.log("...Loading teams page...");
    await this.page.waitForSelector('//button[contains(normalize-space(.), "Add Team")]');
    console.log("✅ Found Add team btn");
    return this.page.locator('//button[contains(normalize-space(.), "Add Team")]');
  }

  /**
   * Navigates to the Team Assistants page and waits for the "Total Assistants" button.
   *
   * @returns {Promise<import('playwright').Locator>} Locator for the "Total Assistants" button.
   * @author Sean McLemore
   */
  async goToTeamAssistantsPage() {
    const teamAssistantsLink = this.page.locator(
      '//a[contains(@href, "team-assistants") and contains(.,"Team Assistants")]'
    );

    // Ensure link is visible and not disabled
    await teamAssistantsLink.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await waitForLinkEnabled(teamAssistantsLink, GLOBAL_TIMEOUT);

    console.log("Loading team assistants page.");

    // Wait for Total Assistants button to appear
    const totalAssistantsBtn = this.page.locator("div.divTableHead", { hasText: "Total Assistants" }).first();
    await totalAssistantsBtn.first().waitFor({ timeout: GLOBAL_TIMEOUT });
    console.log("✅ Found Total Assistants button.");

    return totalAssistantsBtn;
  }

  /**
   * Navigates to the Team Configurations page and waits for the "Add IP Range" button.
   *
   * @returns {Promise<import('playwright').Locator>} Locator for the "Add IP Range" button.
   * @author Sean McLemore
   */
  async goToTeamConfigurationsPage() {
    console.log(" Loading team config page....");

    // Wait for the "Add IP Range" button
    const addIpRangeBtn = this.page.locator('//button[contains(normalize-space(.), "Add IP Range")]');
    await addIpRangeBtn.waitFor({ timeout: GLOBAL_TIMEOUT });
    console.log("✅ Found Add IP Range button.");

    return addIpRangeBtn;
  }

  /**
   * Navigates to the Analytics page and waits for the "Team (active)" header.
   *
   * @returns {Promise<import('playwright').Locator>} Locator for the team header.
   * @author Sean McLemore
   */
  async goToAnalyticsPage() {
    // Click the "Analytics" tab
    const analyticsTab = this.page.locator('//a[contains(normalize-space(.), "Analytics")]');

    await analyticsTab.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await waitForLinkEnabled(analyticsTab, 20000);
    //await Promise.all([this.page.waitForNavigation({ timeout: 15000 }), analyticsTab.click({ force: true })]);
    console.log("Loading Analytics page....");

    const teamHeader = this.page.locator("div.divTableHead", { hasText: "Team (active)" }).first();

    await teamHeader.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await waitForLinkEnabled(teamHeader, 20000);

    console.log("✅ Found Team (active) header.");

    return teamHeader;
  }

  /**
   * Navigates to the Token Requests page and waits for the "Pending Token Requests" title.
   *
   * @returns {Promise<import('playwright').Locator>} Locator for the pending token requests title.
   * @author Sean McLemore
   */
  async goToTokenRequests() {
    // Click the "Token Requests" tab
    const tokenRequestsTab = this.page.locator('//a[contains(normalize-space(.), "Token Requests")]');

    await tokenRequestsTab.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await waitForLinkEnabled(tokenRequestsTab, 20000);

    const pendingTokenRequestsTitle = this.page.locator("div.pageTitle", { hasText: "Pending Token Requests" }).first();

    await pendingTokenRequestsTitle.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await waitForLinkEnabled(pendingTokenRequestsTitle, GLOBAL_TIMEOUT);

    console.log("✅ Found Pending Token Requests title.");

    return pendingTokenRequestsTitle;
  }

  async goToAccessControl() {
    // Click the "Token Requests" tab
    const accessControlTab = this.page.locator('[data-testid="access-control-nav-link"]');

    await accessControlTab.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await waitForLinkEnabled(accessControlTab, GLOBAL_TIMEOUT);

    const accessControlTitle = this.page.locator("div.pageTitle", { hasText: "Access Control" }).first();

    await accessControlTitle.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await waitForLinkEnabled(accessControlTitle, GLOBAL_TIMEOUT);

    console.log("✅ Found Pending Token Requests title.");

    return accessControlTitle;
  }
  /**
   * Navigates to the Redis Cache page and waits for the Redis Cache Management title.
   *
   * @returns {Promise<import('playwright').Locator>} Locator for the Redis Cache title.
   * @author Sean McLemore
   */
  async goToRedisCache() {
    // Click the "Redis Cache" tab
    const redisCacheTab = this.page.locator('//a[contains(normalize-space(.), "Redis Cache")]');

    await redisCacheTab.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await waitForLinkEnabled(redisCacheTab, GLOBAL_TIMEOUT);
    console.log(" Loading redis cache page.");

    const redisCacheTitle = this.page.locator("div.pageTitle", { hasText: "Redis Cache Management" }).first();

    await redisCacheTitle.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await waitForLinkEnabled(redisCacheTitle, GLOBAL_TIMEOUT);

    console.log("✅ Found Redis Cache Management title.");

    return redisCacheTitle;
  }

  /**
   * Navigates to the Organizations page and waits for the "Organization Id" button.
   *
   * @returns {Promise<import('playwright').Locator>} Locator for the "Organization Id" button.
   * @author Sean McLemore
   */
  async goToOrgs() {
    // Click the "Organizations" tab
    const orgsTab = this.page.locator('//a[contains(normalize-space(.), "Organizations")]');

    await orgsTab.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await waitForLinkEnabled(orgsTab, 20000);
    console.log("Loading Organizations page...");

    const orgIdButton = this.page.locator("button.btn.btn-link.header-link", { hasText: "Organization Id" }).first();

    await orgIdButton.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await waitForLinkEnabled(orgIdButton, GLOBAL_TIMEOUT);

    console.log("✅ Found Organization Id button.");

    return orgIdButton;
  }

  /**
   * Navigates to the Manage Assistants page and waits for the "Add Assistant" button.
   *
   * @returns {Promise<import('playwright').Locator>} Locator for the "Add Assistant" button.
   * @author Sean McLemore
   */
  async goToManageAssistantsPage() {
    const addAssistantBtn = this.page.locator("button.btn.btn-primary", { hasText: "Add Assistant" }).first();

    await addAssistantBtn.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await waitForLinkEnabled(addAssistantBtn, GLOBAL_TIMEOUT);

    console.log("✅ Found Add Assistant button.");

    return addAssistantBtn;
  }
}

/**
 * Waits until a locator (typically a link or button) is enabled (i.e., not disabled via class).
 *
 * @param {import('playwright').Locator} locator - The Playwright locator to check.
 * @param {number} [timeoutMs=15000] - Maximum time to wait in milliseconds.
 * @param {number} [intervalMs=500] - Interval between checks in milliseconds.
 * @throws {Error} If the locator remains disabled after the timeout period.
 * @author Sean McLemore
 */
async function waitForLinkEnabled(locator, timeoutMs = 15000, intervalMs = 500) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const classAttr = await locator.getAttribute("class");
    if (!classAttr?.includes("disabled")) {
      return; // enabled now
    }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error("🚫 Team Assistants link stayed disabled after timeout");
}
