import { waitForLoader } from "../../utils/admin-center-helper";
import { PaginationComponent } from "../../components/admin-center/pagination-component";

/**
 * @module TeamAssistants
 * Represents the team assistant of the admin center web application.
 * Provides methods to interact with elements in the team assistant page.
 * @author Sean Mclemore
 */
export class TeamAssistantsPage {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.addteamBtn = page.getByText("Add Team");
    this.newAssistantsTab = page.locator("div[class*='cnx-tabs']:has-text('New assistants')");
    this.approveAssistantconfirmationBtn = page.locator("button.btn.btn-primary", { hasText: "Approve" });
    this.approvedMsg = page.locator("div.modalfinal-header", { hasText: "Approved Successfully" });
    this.modalClose = page.locator('div.modal-footer button:has-text("Close")');
    this.btnGoBack = page.locator('button:has-text("Go Back")');
    this.teamAssistantsTitle = page.locator("div.pageTitle", { hasText: "Team Assistants" });
    this.syncBtn = page.locator('button:has-text("Sync")');
    this.assistantCountLabel = page.locator("span", { hasText: /Approved:\s*\d+/ });

    // Pagination selectors (functions returning locators) — mirrors Teams page pattern
    this.paginationSelectors = {
      nextButton: (page) => page.getByTestId("next-button-team-assistants-selection-pagination"),
      prevButton: (page) => page.getByTestId("go-previous-page-button-team-assistants-selection-pagination"),
      firstButton: (page) => page.getByTestId("go-first-page-button-team-assistants-selection-pagination"),
      lastButton: (page) => page.getByTestId("last-page-button-team-assistants-selection-pagination"),
      currentPageNumber: (page) => () => page.locator("li.page-item.active > button.page-link"),
      goToPageInput: (page) => page.getByTestId("go-to-page-button-team-assistants-selection-pagination"),
      itemsPerPageInput: (page) => page.getByTestId("change-page-size-selection-team-assistants-selection-pagination"),
      updateItemsPerPageBtn: (page) => page.getByTestId("update-page-size-button-team-assistants-selection-pagination"),
      pageButtons: (page) => page.getByTestId(/^go-to-page-button-team-assistants-selection-pagination-/),
    };

    // lazy init for PaginationComponent (same pattern as Teams page)
    this.pagination = null;
  }

  /**
   * Clicks on a team from the list based on the team name.
   *
   * This method locates the team in the list by its name, waits for the element to be visible,
   * and then clicks on it. After the click, it waits for a section title that matches the given team name.
   *
   *
   * @async
   * @function clickOnTeamFromList
   * @param {string} teamname - The name of the team to click on.
   *
   * @example
   * await clickOnTeamFromList("CX");
   *
   * @returns {Promise<void>} Resolves once the team is clicked and the section title is visible.
   * @throws {Error} Throws an error if the team item is not found or cannot be clicked.
   */
  /**
   * Clicks the Sync button to refresh team assistant counts and waits for the page to update.
   */
  async syncTeamAssistantCount() {
    await this.syncBtn.waitFor({ state: "visible" });
    await this.syncBtn.click();
    console.log("Clicked Sync button to refresh team assistant count");
    await waitForLoader(this.page);
  }

  async clickOnTeamFromList(teamname) {
    await waitForLoader(this.page);
    console.log("Select team from the list...");
    const teamItem = this.page.locator("div.divTableRow.team-row >> div.divTableCell", {
      hasText: teamname,
    });
    await teamItem.waitFor({ state: "visible" });
    await teamItem.click();
    await waitForLoader(this.page);
    const sectionTitle = this.page.locator("span.sectionTitle", {
      hasText: teamname,
    });
    await sectionTitle.waitFor({ state: "visible" });
    console.log("clicked", teamItem);
  }

  /**
   * This method approves or rejects an assistant based on the provided assistant name and button text.
   * It performs the following actions:
   * 1. Waits for and clicks the new assistants tab to make it visible.
   * 2. Locates the row containing the specified assistant name.
   * 3. Locates the button (either approve or reject) in the same row by its text.
   * 4. Waits for the button to be visible, then clicks it.
   * 5. Waits for the confirmation button to appear, then clicks it.
   * 6. Waits for the approval message to be visible.
   * 7. Logs the action taken for the assistant.
   *
   * @param {string} assistantName - The name of the assistant to approve or reject.
   * @param {string} buttonText - The text of the button to click (e.g., "Approve" or "Reject").
   * @param {string} goBack - this is a flag to close modal and go back to the main assistant list.
   * @returns {Promise<void>} A promise that resolves once the assistant is approved or rejected.
   * @throws {Error} If any element is not found or there is an issue clicking the button.
   *
   * @author Sean McLemore
   */
  async approveOrRejectAssistants(assistantName, buttonText, goBack = false) {
    console.log("Verifying button: " + buttonText);

    try {
      await this.newAssistantsTab.waitFor({ state: "visible" });
      await this.newAssistantsTab.click();

      const teamCell = this.page.locator(`div.divTableCell`, {
        hasText: assistantName,
      });

      const row = teamCell.locator("..");
      const approveOrRejectBtn = row.locator(`div.divTableCell button:has-text("${buttonText}")`);
      await approveOrRejectBtn.waitFor({ state: "visible" });
      await approveOrRejectBtn.click();

      await this.approveAssistantconfirmationBtn.waitFor({ state: "visible" });
      await this.approveAssistantconfirmationBtn.click();

      await this.approvedMsg.waitFor({ state: "visible" });

      console.log(`Clicked the '${buttonText}' button for team '${assistantName}'`);

      if (goBack) {
        await this.modalClose.click();
        await this.btnGoBack.click();
      }

      return true; // process completed successfully
    } catch (error) {
      console.error(`Error clicking the button for team '${assistantName}':`, error);
      return false; // process failed
    }
  }

  /*
  * This method captures approve or pending assistant count in the team assistant page 
  * @param {string} statusText - carries "Approved:"/"Pending:" string value to pass in locator 
  * @param {int} indexToExtract - carries 1 or 2 index to handle for approve and pending assistant count
  * @returns {actualAssistantCount,
      assistantCount,}  - to return assistant row count and approved /pending count
  * @throws {Error} - If any error in approve Or Pending Assistant Count 
  * @author Lalitha
  */
  async approveOrPendingAssistantCount(statusText, indexToExtract, assistantTabName) {
    try {
      // Find the tab button and click it
      const tabContainer = this.page.locator(".tabs-container");
      const tabBtn = tabContainer.getByRole("tab").filter({ hasText: assistantTabName });
      await tabBtn.first().click();

      // Locate the corresponding tab panel (div that holds the rows)
      // Usually the tab button has aria-controls pointing to the panel id
      const tabPanelId = await tabBtn.first().getAttribute("aria-controls");
      const tabPanel = this.page.locator(`#${tabPanelId}`);
      await tabPanel.waitFor({ state: "visible" });

      // Count all the rows inside this panel
      const assistantRows = tabPanel.locator("div.divTableRow");
      const actualAssistantCount = await assistantRows.count();
      console.log("Assistant Row count:", actualAssistantCount);

      // Get the approved/pending count from the span
      const assistantSpan = await this.page.locator("span").filter({ hasText: statusText });
      const assistantText = await assistantSpan.innerText();
      const parts = assistantText.split(":");
      const assistantCount = parseInt(parts[indexToExtract].trim());

      console.log("Assistant count for Approved/Pending:", assistantCount);
      return {
        actualAssistantCount,
        assistantCount,
      };
    } catch (error) {
      console.error("Error in approveOrPendingAssistantCount:", error.message);
      return {
        actualAssistantCount: null,
        assistantCount: null,
        error: error.message,
      };
    }
  }

  /*
   * This method captures approve or pending assistant tab count in the team assistant page
   * @param {string} assistantTabName - carries New assistants/Active assistants string value to pass in locator
   * @returns assistantTabCount - to return assistant tab count based on the parameter
   * @throws {Error} - if number not found in the New assistants/Active assistants tab.
   * @author Lalitha
   */
  async teamAssistanttab(assistantTabName) {
    try {
      // Scope search to the tab buttons
      const tabButtons = this.page.locator("button.icon-btn");
      const tabBtn = tabButtons.filter({ hasText: assistantTabName }).first();

      // Wait and click
      await tabBtn.waitFor({ state: "visible" });
      await tabBtn.click();

      // Get the text content and extract the number
      let tabText = await tabBtn.textContent();
      if (!tabText) {
        tabText = "";
      }

      const numberRegex = /\d+/;
      const match = numberRegex.exec(tabText);

      if (match) {
        const assistantTabCount = parseInt(match[0]);
        console.log(`${assistantTabName} Tab Count:`, assistantTabCount);
        return assistantTabCount;
      } else {
        console.log("Number not found in the tab text.");
        return 0;
      }
    } catch (error) {
      console.error(`Error in teamAssistanttab for '${assistantTabName}':`, error);
      return 0;
    }
  }

  async paginationItemsPerPage(tabName, itemsPerPage, expectedRowCount) {
    let inputTestId, submitBtnTestId;

    switch (tabName) {
      case "Active assistants":
        inputTestId = "change-page-size-selection-team-assistants-manage-active-pagination";
        submitBtnTestId = "update-page-size-button-team-assistants-manage-active-pagination";
        break;
      case "New assistants":
        inputTestId = "change-page-size-selection-team-assistants-manage-pending-pagination";
        submitBtnTestId = "update-page-size-button-team-assistants-manage-pending-pagination";
        break;
      default:
        throw new Error(`Unknown tab: ${tabName}`);
    }

    const input = this.page.locator(`input[data-testid="${inputTestId}"]`);
    await input.fill(itemsPerPage.toString());

    const submitBtn = this.page.locator(`button[data-testid="${submitBtnTestId}"]`);
    await submitBtn.click();

    console.log(`Pagination set to ${itemsPerPage} items per page for ${tabName} tab.`);

    // Wait until the table has the expected number of rows
    const rowsLocator = this.page.locator("div.divTableBody");
    await rowsLocator.first().waitFor({ state: "attached" });
    await this.page.waitForFunction(
      ([bodySelector, rowSelector, expectedCount]) => {
        const bodies = Array.from(document.querySelectorAll(bodySelector));
        let totalRows = 0;
        for (const body of bodies) {
          totalRows += body.querySelectorAll(rowSelector).length;
        }
        return totalRows >= expectedCount;
      },
      ["div.divTableBody", ".divTableRow", expectedRowCount]
    );
  }

  /**
   * Returns the locator for every cell in the Team Assistants listing table
   * (outer teams list shown before drilling into a team). Used by tests
   * that scan the listing for invariants (e.g. no negative count tokens).
   * @returns {import('@playwright/test').Locator}
   */
  getAllListingCells() {
    return this.page.locator("div.divTableRow div.divTableCell");
  }

  /**
   * Returns the locator for the New Assistants grid body (second divTableBody).
   * Used by tests that need to scan the pending-tab grid without reaching
   * into `.page` directly.
   * @returns {import('@playwright/test').Locator}
   */
  getNewAssistantsGridBody() {
    return this.page.locator("div.divTableBody").nth(1);
  }

  /**
   * Returns the locator for the first row in the New Assistants grid.
   * @returns {import('@playwright/test').Locator}
   */
  getFirstPendingRow() {
    return this.getNewAssistantsGridBody().locator("div.divTableRow").first();
  }

  /**
   * Reads the assistant name from the first cell of the first pending row.
   * Returns an empty string if the row has no visible cell text.
   * @returns {Promise<string>}
   */
  async getFirstPendingRowName() {
    const firstCell = this.getFirstPendingRow().locator("div.divTableCell").first();
    return ((await firstCell.textContent()) ?? "").trim();
  }

  async getAssistantRowCount(tabName) {
    try {
      // Get the table body based on tab name
      let tableBody;
      if (tabName === "Active assistants") {
        tableBody = this.page.locator("div.divTableBody").first();
      } else if (tabName === "New assistants") {
        tableBody = this.page.locator("div.divTableBody").nth(1);
      } else {
        throw new Error(`Unknown tab: ${tabName}`);
      }

      // Wait for the table to be visible
      await tableBody.waitFor({ state: "visible" });

      // Count the number of rows in the table
      const rows = tableBody.locator("div.divTableRow");
      const rowCount = await rows.count();

      console.log(`${tabName} Row Count:`, rowCount);
      return rowCount;
    } catch (error) {
      console.error(`Error counting rows for ${tabName}:`, error);
      return 0;
    }
  }
  /* -------------------------
   * Pagination wrapper methods (mirror Teams page exactly)
   * ------------------------- */

  /**
   * Use pagination to go to a specific page
   * @param {number} pageNumber
   */
  async goToPage(pageNumber) {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    await this.pagination.goToPage(pageNumber);
  }

  /**
   * Go to next page using pagination
   */
  async nextPage() {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    await this.pagination.goToNextPage();
  }

  /**
   * Returns the currently active page number (reads page button text)
   * @returns {number|null}
   */
  async getCurrentPageNumber() {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    return await this.pagination.getCurrentPageNumber();
  }

  /**
   * Go to previous page using pagination
   */
  async prevPage() {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    await this.pagination.goToPreviousPage();
  }

  /**
   * Go to first page using pagination
   */
  async goToFirstPage() {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    await this.pagination.goToFirstPage();
  }

  /**
   * Go to last page using pagination
   */
  async goToLastPage() {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    await this.pagination.goToLastPage();
  }

  /**
   * Return number of pagination buttons (total pages)
   * @returns {number}
   */
  async getTotalPages() {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    return await this.pagination.getTotalPages();
  }

  /**
   * Return the items-per-page value in the input box
   * @returns {number}
   */
  async getItemsPerPage() {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    return await this.pagination.getItemsPerPage();
  }

  /**
   * Change items per page using pagination component
   * @param {number} count
   */
  async changeItemsPerPage(count) {
    if (!this.pagination) {
      this.pagination = new PaginationComponent(this.page, this.paginationSelectors);
    }
    await this.pagination.changeItemsPerPage(count);
  }
}
