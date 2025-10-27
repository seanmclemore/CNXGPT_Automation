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
   */
  async login(email, password, pageName) {
    const url = `${this.baseUrl}${pageName}`;
    console.log("Navigating to: " + url);
    await this.page.goto(url);

    const safeAction = async (action, successMsg, errorMsg) => {
      try {
        await action();
        if (successMsg) {
          console.log(successMsg);
        }
      } catch (e) {
        throw new Error(`${errorMsg}: ${e.message}`);
      }
    };

    await safeAction(
      async () => await this.page.locator("#signInName").fill(email),
      "✅ Typed email... " + email.replace(/^(.{2}).+(@.+)$/, "$1***$2"),
      "❌ Failed to fill email"
    );

    await safeAction(
      async () => await this.page.locator("#continue").click(),
      "✅ Clicked on continue...",
      "❌ Failed to click continue"
    );

    await safeAction(
      async () => await this.page.locator("#password").fill(password),
      "✅ Typed password... " + "*".repeat(Math.min(password.length, 8)),
      "❌ Failed to fill password"
    );

    await safeAction(
      async () => await this.page.locator("#next").click(),
      "✅ Clicked on next...",
      "❌ Failed to click next"
    );

    await safeAction(
      async () =>
        await this.page.waitForSelector('//div[@id="orgselect"]//div[contains(@class,"organization_option")]', {
          timeout: 20000,
        }),
      "✅ Organization options loaded",
      "❌ Organization options did not load"
    );

    const concentrixRadio = await this.page.locator(
      '//div[contains(@class, "organization_option")][.//text()[contains(., "Concentrix")]]//input[@type="radio"]'
    );

    if (!concentrixRadio) {
      throw new Error("❌ Organization option 'Concentrix' not found");
    }

    await safeAction(
      async () => await concentrixRadio.click(),
      "✅ Selected organization: Concentrix",
      "❌ Failed to click Concentrix radio"
    );

    await safeAction(
      async () => {
        await this.page.waitForSelector('//button[@id="continue" or contains(text(), "Continue")]', { timeout: 10000 });
        await this.page.click('//button[@id="continue" or contains(text(), "Continue")]');
      },
      "✅ Clicked Continue after selecting organization",
      "❌ Failed to click Continue"
    );

    const expectedTitle = this.getExpectedTitle(pageName);
    console.log("Expected page title:", expectedTitle);
    if (expectedTitle) {
      await safeAction(
        async () =>
          await this.page.waitForSelector(
            `//div[contains(@class, "pageTitle") and normalize-space(text())="${expectedTitle}"]`,
            { timeout: 30000 }
          ),
        `✅ Confirmed "${expectedTitle}" page is loaded and user is signed in`,
        `❌ ${expectedTitle} page did not load`
      );
    } else {
      console.log("✅ Teams page loaded (no title check required).");
    }
  }

  //TODO: MOVE BELOW METHODS TO SEPARATE PAGE OBJECT FILE

  //================ Helper methods =================//

  async waitForLinkEnabled(locator, timeoutMs = 15000, intervalMs = 500) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const classAttr = await locator.getAttribute("class");
      if (!classAttr?.includes("disabled")) {
        return;
      }
      await new Promise((r) => setTimeout(r, intervalMs));
    }
    throw new Error("🚫 Link stayed disabled after timeout");
  }

  async waitForVisibleOrAccessDenied(page, locator, timeout = 10000) {
    const accessDenied = page.locator("div", { hasText: "Access denied" });
    if ((await accessDenied.count()) > 0) {
      console.warn("⚠️ Access denied detected! Skipping element wait.");
      return null;
    }

    try {
      await locator.waitFor({ state: "visible", timeout });
      return locator;
    } catch (e) {
      console.error("❌ Element not found! Capturing page snapshot...");
      try {
        await page.screenshot({ path: "failure-screenshot.png", fullPage: true });
        console.log("📸 Screenshot saved as failure-screenshot.png");
      } catch (screenshotError) {
        console.warn("⚠️ Could not save screenshot:", screenshotError.message);
      }
      const html = await page.content();
      console.log("Page HTML snapshot (truncated):", html.slice(0, 5000));
      throw e;
    }
  }

  //TODO: move to helper file
  /**
   * Returns the expected page title based on the pageName passed from the test.
   */
  getExpectedTitle(pageName) {
    if (!pageName) {
      return "Teams"; // default title for empty pageName
    }
    switch (pageName) {
      case "team-assistants":
        return "Team Assistants";
      case "team-configurations":
        return "Team Configurations";
      case "analytics":
        return "Analytics";
      case "manageassistants":
        return "Manage Assistants";
      case "pendingtokenrequests":
        return "Pending Token Requests";
      case "organizations":
        return "Organizations";
      case "RedisCacheManagement":
        return "Redis Cache Management";
      default:
        return "";
    }
  }

  //================ Page navigation methods =================//

  async goToTeamsPage() {
    console.log("...Loading Teams page...");
    console.log("Current URL:", await this.page.url());

    const pageTitle = this.page.locator("div.pageTitle", { hasText: "Teams" }).first();
    await pageTitle.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });

    const totalMembersButton = await this.waitForVisibleOrAccessDenied(
      this.page,
      this.page.locator('[data-testid="sync-team-member-count-button"]'),
      10000
    );

    if (totalMembersButton) {
      console.log("✅ Total Members button is visible!");
    } else {
      console.warn("⚠️ Skipping Total Members button actions due to access restrictions.");
    }

    return totalMembersButton;
  }

  async goToTeamAssistantsPage() {
    console.log("...Loading Team Assistants page...");
    console.log("Current URL:", await this.page.url());

    // Wait for the Team Assistants link
    const teamAssistantsLink = this.page.locator(
      '//a[contains(@href, "team-assistants") and contains(.,"Team Assistants")]'
    );
    await teamAssistantsLink.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await this.waitForLinkEnabled(teamAssistantsLink, GLOBAL_TIMEOUT);

    // Wait for the Total Assistants button or detect access denied
    const totalAssistantsBtn = await this.waitForVisibleOrAccessDenied(
      this.page,
      this.page.locator("div.divTableHead", { hasText: "Total Assistants" }).first(),
      GLOBAL_TIMEOUT
    );

    if (!totalAssistantsBtn) {
      console.warn("⚠️ Access denied — skipping Total Assistants validation.");
      // Return a dummy object with safe no-op methods to avoid crashing
      return {
        isVisible: async () => false,
        click: async () => {},
        textContent: async () => null,
      };
    }

    console.log("✅ Found Total Assistants button.");
    return totalAssistantsBtn;
  }

  //TODO: Refactor similar methods to use waitForVisibleOrAccessDenied helper
  async goToTeamConfigurationsPage() {
    console.log("...Loading Team Configurations page...");
    console.log("Current URL:", await this.page.url());
    const addIpRangeBtn = this.page.locator('//button[contains(normalize-space(.), "Add IP Range")]');
    await addIpRangeBtn.waitFor({ timeout: GLOBAL_TIMEOUT });
    console.log("✅ Found Add IP Range button.");
    return addIpRangeBtn;
  }

  async goToAnalyticsPage() {
    console.log("...Loading Analytics page...");
    console.log("Current URL:", await this.page.url());
    const analyticsTab = this.page.locator('//a[contains(normalize-space(.), "Analytics")]');
    await analyticsTab.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await this.waitForLinkEnabled(analyticsTab, GLOBAL_TIMEOUT);

    const teamHeader = this.page.locator("div.divTableHead", { hasText: "Team (active)" }).first();
    await teamHeader.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await this.waitForLinkEnabled(teamHeader, GLOBAL_TIMEOUT);

    console.log("✅ Found Team (active) header.");
    return teamHeader;
  }

  async goToTokenRequests() {
    console.log("...Loading Token Requests page...");
    console.log("Current URL:", await this.page.url());
    const tokenRequestsTab = this.page.locator('//a[contains(normalize-space(.), "Token Requests")]');
    await tokenRequestsTab.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await this.waitForLinkEnabled(tokenRequestsTab, GLOBAL_TIMEOUT);

    const pendingTokenRequestsTitle = this.page.locator("div.pageTitle", { hasText: "Pending Token Requests" }).first();
    await pendingTokenRequestsTitle.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await this.waitForLinkEnabled(pendingTokenRequestsTitle, GLOBAL_TIMEOUT);

    console.log("✅ Found Pending Token Requests title.");
    return pendingTokenRequestsTitle;
  }

  async goToAccessControl() {
    console.log("...Loading Access Control page...");
    console.log("Current URL:", await this.page.url());
    const accessControlTab = this.page.locator('[data-testid="access-control-nav-link"]');
    await accessControlTab.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await this.waitForLinkEnabled(accessControlTab, GLOBAL_TIMEOUT);

    const accessControlTitle = this.page.locator("div.pageTitle", { hasText: "Access Control" }).first();
    await accessControlTitle.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await this.waitForLinkEnabled(accessControlTitle, GLOBAL_TIMEOUT);

    console.log("✅ Found Access Control title.");
    return accessControlTitle;
  }

  async goToRedisCache() {
    console.log("...Loading Redis Cache page...");
    console.log("Current URL:", await this.page.url());
    const redisCacheTab = this.page.locator('//a[contains(normalize-space(.), "Redis Cache")]');
    await redisCacheTab.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await this.waitForLinkEnabled(redisCacheTab, GLOBAL_TIMEOUT);

    const redisCacheTitle = this.page.locator("div.pageTitle", { hasText: "Redis Cache Management" }).first();
    await redisCacheTitle.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await this.waitForLinkEnabled(redisCacheTitle, GLOBAL_TIMEOUT);

    console.log("✅ Found Redis Cache Management title.");
    return redisCacheTitle;
  }

  async goToOrgs() {
    console.log("...Loading Organizations page...");
    console.log("Current URL:", await this.page.url());
    const orgsTab = this.page.locator('//a[contains(normalize-space(.), "Organizations")]');
    await orgsTab.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await this.waitForLinkEnabled(orgsTab, 20000);

    const orgIdButton = this.page.locator("button.btn.btn-link.header-link", { hasText: "Organization Id" }).first();
    await orgIdButton.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await this.waitForLinkEnabled(orgIdButton, GLOBAL_TIMEOUT);

    console.log("✅ Found Organization Id button.");
    return orgIdButton;
  }

  async goToManageAssistantsPage() {
    console.log("...Loading Manage Assistants page...");
    console.log("Current URL:", await this.page.url());
    const addAssistantBtn = this.page.locator("button.btn.btn-primary", { hasText: "Add Assistant" }).first();
    await addAssistantBtn.waitFor({ state: "visible", timeout: GLOBAL_TIMEOUT });
    await this.waitForLinkEnabled(addAssistantBtn, GLOBAL_TIMEOUT);

    console.log("✅ Found Add Assistant button.");
    return addAssistantBtn;
  }
}
