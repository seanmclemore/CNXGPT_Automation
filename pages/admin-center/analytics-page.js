export class AnalyticsPage {
  constructor(page) {
    this.page = page;

    this.pageTitle = page.locator("div.pageTitle");
    this.teamSummaryExportBtn = page.getByTestId("analytics-users-section-team-summary-download");

    // Date-range filter — rendered as a <select> combobox
    this.dateFilterDropdown = page.getByTestId("date-range-selector");

    // Team summary table — second divTable on the page (first is Org Summary).
    // Uses the same selector pattern as the export-teams-summary test.
    this.teamSummaryTable = page.locator("div.divTable").nth(1);
    this.teamSummaryHeaders = this.teamSummaryTable.locator("div.divTableHead div.divTableCell");
    this.teamSummaryRows = this.teamSummaryTable.locator("div.divTableBody div.divTableRow");

    // No-data banner
    this.noDataMessage = page.getByText("No Teams Data Available");

    // Navigation to User Metrics is handled entirely in navigateToUserMetrics()
    // via a DOM TreeWalker evaluate — no constructor locator needed.
  }

  /**
   * Waits for the Analytics page to be fully loaded.
   */
  async waitForPageLoad() {
    await this.pageTitle.waitFor({ state: "visible", timeout: 15000 });
    console.log("Analytics page loaded");
  }

  /**
   * Navigates to the User Metrics drill-down page by clicking the Users details link.
   */
  async navigateToUserMetrics() {
    // Wait for page data to stabilize so the link has time to render.
    await Promise.race([
      this.teamSummaryRows.first().waitFor({ state: "visible", timeout: 15000 }),
      this.noDataMessage.waitFor({ state: "visible", timeout: 15000 }),
    ]).catch(() => {});

    // Strategy 1 — TreeWalker: text phrases that might label the navigation link.
    // Strategy 2 — href scan for any <a> containing "user" or "metric".
    // Strategy 3 — cursor:pointer ancestor of the "Users" label in the org summary
    //              (the tile itself is clickable but has no href or explicit link text).
    const evalResult = await this.page.evaluate(() => {
      // --- 1. text phrase scan ---
      const textPatterns = [
        /click here for more details/i,
        /more details/i,
        /view details/i,
        /user metrics/i,
        /users summary/i,
        /view more/i,
      ];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        const parent = node.parentElement;
        if (!parent || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(parent.tagName)) {
          continue;
        }
        const text = node.textContent.trim();
        for (const pattern of textPatterns) {
          if (pattern.test(text)) {
            parent.click();
            return { found: true, strategy: "text", text: text.slice(0, 80), tag: parent.tagName };
          }
        }
      }

      // --- 2. href scan ---
      const userLink = [...document.querySelectorAll("a[href]")].find((a) =>
        /user|metric/i.test(a.getAttribute("href") || "")
      );
      if (userLink) {
        userLink.click();
        return { found: true, strategy: "href", href: userLink.getAttribute("href") };
      }

      // --- 3. click parent of "Users" in org summary (first divTable), regardless of cursor style.
      //        The Users tile may have a React onClick handler without cursor:pointer CSS. ---
      const orgSummary = document.querySelector("div.divTable");
      if (orgSummary) {
        const usersLeaves = [...orgSummary.querySelectorAll("*")].filter(
          (el) => el.childElementCount === 0 && /^users?$/i.test(el.textContent.trim())
        );
        if (usersLeaves.length > 0) {
          const parent = usersLeaves[0].parentElement;
          if (parent && parent !== document.body) {
            parent.click();
            return {
              found: true,
              strategy: "users-parent-click",
              tag: parent.tagName,
              cls: (parent.className || "").toString().slice(0, 60),
              testId: parent.dataset?.testid ?? null,
            };
          }
        }
      }

      // Not found — collect ALL testIds (unfiltered) and leaf pointer-elements for diagnosis.
      const allTestIds = [...document.querySelectorAll("[data-testid]")]
        .map((el) => ({ testId: el.dataset.testid, tag: el.tagName, text: el.textContent.trim().slice(0, 30) }))
        .slice(0, 30);
      const allLinks = [...document.querySelectorAll("a[href]")]
        .map((a) => ({ href: a.getAttribute("href"), text: a.textContent.trim().slice(0, 40) }))
        .slice(0, 20);
      const pointerLeaves = [...document.querySelectorAll("*")]
        .filter(
          (el) =>
            el.childElementCount === 0 && el.offsetParent !== null && window.getComputedStyle(el).cursor === "pointer"
        )
        .map((el) => ({
          tag: el.tagName,
          text: el.textContent.trim().slice(0, 40),
          testId: el.dataset?.testid ?? null,
        }))
        .slice(0, 20);
      return { found: false, url: location.href, allTestIds, allLinks, pointerLeaves };
    });

    if (evalResult.found && evalResult.strategy !== "users-parent-click") {
      // text / href strategies navigate automatically — trust them.
      console.log(
        "[navigateToUserMetrics] success:",
        JSON.stringify({ strategy: evalResult.strategy, text: evalResult.text })
      );
      console.log("Navigated to User Metrics page");
      return;
    }

    if (evalResult.found && evalResult.strategy === "users-parent-click") {
      // Blind click — verify that navigation actually happened before accepting it.
      const navigated = await this.page
        .getByText("Users Summary")
        .waitFor({ state: "visible", timeout: 5000 })
        .then(() => true)
        .catch(() => false);
      if (navigated) {
        console.log("[navigateToUserMetrics] success via users-parent-click");
        return;
      }
      console.log("[navigateToUserMetrics] users-parent-click did not navigate, falling through to URL strategy");
    }

    // Strategy 4 — URL navigation.
    // App routes use no-separator lowercase (manageassistants, accesscontrol) OR
    // hyphenated (team-assistants, feedback-report). Try both variants.
    const origin = this.page.url().replace(/\/[^/]*$/, ""); // strip last path segment
    const urlCandidates = [
      `${origin}/userssummary`,
      `${origin}/usermetrics`,
      `${origin}/users-summary`,
      `${origin}/user-metrics`,
      `${origin}/analytics/users`,
      `${origin}/analytics/userssummary`,
    ];
    console.log("[navigateToUserMetrics] trying URL candidates:", urlCandidates);

    for (const candidate of urlCandidates) {
      await this.page.goto(candidate);
      await this.page.waitForLoadState("domcontentloaded");
      const isMetrics = await this.page
        .getByText("Users Summary")
        .isVisible()
        .catch(() => false);
      if (isMetrics) {
        console.log(`[navigateToUserMetrics] reached User Metrics via URL: ${candidate}`);
        return;
      }
    }

    // All strategies failed — surface full diagnostics in the error.
    console.log("[navigateToUserMetrics] ALL FAILED:", JSON.stringify(evalResult));
    throw new Error(
      `Cannot navigate to User Metrics. URL: ${evalResult.url} | ` +
        `allTestIds: ${JSON.stringify(evalResult.allTestIds?.slice(0, 10))} | ` +
        `pointerLeaves: ${JSON.stringify(evalResult.pointerLeaves?.slice(0, 8))} | ` +
        `links: ${JSON.stringify(evalResult.allLinks)}`
    );
  }

  /**
   * Selects a date-range option from the dropdown by partial label match.
   * @param {string} label - Partial text to match, e.g. "LAST 7 DAYS", "LAST 30 DAYS", "LAST 3 MONTHS"
   */
  async selectDateFilter(label) {
    await this.dateFilterDropdown.waitFor({ state: "visible" });

    // Option labels contain dynamic dates (e.g. "LAST 7 DAYS (04/04/2026 - 04/10/2026)"),
    // so find the full label that starts with the provided partial text.
    const allOptions = await this.getDateFilterOptions();
    const match = allOptions.find((opt) => opt.toUpperCase().startsWith(label.toUpperCase()));
    if (!match) {
      throw new Error(`No date filter option matching "${label}". Available: ${allOptions.join(", ")}`);
    }

    await this.dateFilterDropdown.selectOption({ label: match });
    console.log(`Selected date filter: ${match}`);
    // Wait for the table data or no-data banner to reflect the new filter.
    // Use 20 s to accommodate slower date ranges (e.g. LAST 3 MONTHS).
    await Promise.race([
      this.teamSummaryRows.first().waitFor({ state: "visible", timeout: 20000 }),
      this.noDataMessage.waitFor({ state: "visible", timeout: 20000 }),
    ]).catch(() => {});
  }

  /**
   * Returns the currently selected date filter text.
   * @returns {Promise<string>}
   */
  async getSelectedDateFilter() {
    await this.dateFilterDropdown.waitFor({ state: "visible" });
    const selected = await this.dateFilterDropdown.locator("option:checked").textContent();
    return selected.trim();
  }

  /**
   * Returns all available date filter option labels.
   * @returns {Promise<string[]>}
   */
  async getDateFilterOptions() {
    await this.dateFilterDropdown.waitFor({ state: "visible" });
    const options = this.dateFilterDropdown.locator("option");
    const texts = await options.allTextContents();
    return texts.map((t) => t.trim());
  }

  /**
   * Returns true when team data is present (table visible), false when the no-data banner shows.
   * @returns {Promise<boolean>}
   */
  async hasTeamData() {
    const noData = await this.noDataMessage.isVisible().catch(() => false);
    return !noData;
  }

  /**
   * Returns the visible column header texts from the team summary table.
   * Requires data to be present.
   * @returns {Promise<string[]>}
   */
  async getTeamSummaryColumnHeaders() {
    // Wait for the team summary table (nth(1)) rows to be visible before reading headers.
    await this.teamSummaryRows.first().waitFor({ state: "visible", timeout: 15000 });

    // Use evaluate scoped to the second divTable so we always read the Team Summary
    // headers regardless of the exact class name on the header container element.
    const headers = await this.page.evaluate(() => {
      const tables = document.querySelectorAll("div.divTable");
      const teamTable = tables[1]; // index 1 = Team Summary (index 0 = Org Summary)
      if (!teamTable) {
        return [];
      }

      const body = teamTable.querySelector(".divTableBody");
      if (!body) {
        return [];
      }

      // The header is the element immediately before the body, or the first child.
      const headerArea = body.previousElementSibling ?? teamTable.children[0];
      if (!headerArea || headerArea === body) {
        return [];
      }

      const leafTexts = [];
      for (const el of headerArea.querySelectorAll("*")) {
        if (el.children.length === 0 && el.textContent.trim()) {
          const text = el.textContent.trim();
          // Skip sort icons / non-letter symbols (e.g. ▲, ↑, ↓)
          if (/[a-zA-Z]/.test(text)) {
            leafTexts.push(text);
          }
        }
      }
      return leafTexts;
    });

    console.log("[getTeamSummaryColumnHeaders] returned:", JSON.stringify(headers));
    return headers;
  }

  /**
   * Returns the number of data rows currently visible in the team summary table.
   * @returns {Promise<number>}
   */
  async getTeamSummaryRowCount() {
    return await this.teamSummaryRows.count();
  }

  /**
   * Returns all team names listed in the team summary table.
   * @returns {Promise<string[]>}
   */
  async getTeamNames() {
    await this.teamSummaryRows.first().waitFor({ state: "visible", timeout: 15000 });
    const count = await this.teamSummaryRows.count();
    const names = [];
    for (let i = 0; i < count; i++) {
      const firstCell = this.teamSummaryRows.nth(i).locator("div.divTableCell").first();
      const text = await firstCell.textContent();
      if (text) {
        names.push(text.trim());
      }
    }
    return names;
  }

  /**
   * Checks whether a specific team name appears in the team summary table.
   * @param {string} teamName
   * @returns {Promise<boolean>}
   */
  async isTeamNameVisible(teamName) {
    const names = await this.getTeamNames();
    return names.some((n) => n.includes(teamName));
  }
}
