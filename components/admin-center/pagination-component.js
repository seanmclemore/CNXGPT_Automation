export class PaginationComponent {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {Object} selectors - The selectors for this pagination instance (functions returning locators)
   */
  constructor(page, selectors) {
    this.page = page;
    this.setPage(page, selectors);
  }

  setPage(page, selectors) {
    this.page = page;

    // Call the selector functions to get locators
    this.nextButton = selectors.nextButton(page);
    this.prevButton = selectors.prevButton(page);
    this.firstButton = selectors.firstButton(page);
    this.lastButton = selectors.lastButton(page);
    this.currentPageNumber = selectors.currentPageNumber(page);
    this.goToPageInput = selectors.goToPageInput(page);
    this.itemsPerPageInput = selectors.itemsPerPageInput(page);
    this.updateItemsPerPageBtn = selectors.updateItemsPerPageBtn(page);
    this.pageButtons = selectors.pageButtons(page); // For getTotalPages
  }

  async goToNextPage() {
    try {
      const current = await this.getCurrentPageNumber();
      await this.nextButton.waitFor({ state: "visible" });
      await this.nextButton.scrollIntoViewIfNeeded();
      await this.page.waitForTimeout(200); // small pause
      await this.nextButton.click({ force: true });
      console.log("Clicked next page button");
      await this.waitForPagination(current + 1);
    } catch (error) {
      console.error("Error going to next page:", error);
    }
  }

  async goToPreviousPage() {
    try {
      const current = await this.getCurrentPageNumber();
      if (!current || current <= 1) {
        return;
      } // already first page
      await this.prevButton.waitFor({ state: "visible" });
      await this.prevButton.scrollIntoViewIfNeeded();
      await this.page.waitForTimeout(200);
      await this.prevButton.click({ force: true });
      console.log("Clicked previous page button");
      await this.waitForPagination(current - 1);
    } catch (error) {
      console.error("Error going to previous page:", error);
    }
  }

  async goToFirstPage() {
    try {
      const current = await this.getCurrentPageNumber();
      if (current === 1) {
        return;
      }
      await this.firstButton.waitFor({ state: "visible" });
      await this.firstButton.scrollIntoViewIfNeeded();
      await this.page.waitForTimeout(200);
      await this.firstButton.click({ force: true });
      console.log("Clicked first page button");
      await this.waitForPagination(1);
    } catch (error) {
      console.error("Error going to first page:", error);
    }
  }

  async goToLastPage() {
    try {
      const totalPages = await this.getTotalPages();
      const current = await this.getCurrentPageNumber();
      if (current === totalPages) {
        return;
      }
      await this.lastButton.waitFor({ state: "visible" });
      await this.lastButton.scrollIntoViewIfNeeded();
      await this.page.waitForTimeout(200);
      await this.lastButton.click({ force: true });
      console.log("Clicked last page button");
      await this.waitForPagination(totalPages);
    } catch (error) {
      console.error("Error going to last page:", error);
    }
  }

  async goToPage(pageNumber) {
    try {
      await this.goToPageInput.fill(String(pageNumber));
      await this.goToPageInput.press("Enter");
      console.log(`Navigated to page ${pageNumber}`);
      // wait until the page number equals the target
      await this.page.waitForFunction((target) => {
        const btn = document.querySelector("li.page-item.active > button.page-link");
        return btn && btn.textContent.trim() === target.toString();
      }, pageNumber);
    } catch (error) {
      console.error("Error going to specific page:", error);
    }
  }

  async changeItemsPerPage(count) {
    try {
      const tableRows = this.page.locator("div.divTableBody > div.divTableRow");

      await this.itemsPerPageInput.fill(String(count));
      await this.updateItemsPerPageBtn.click();

      console.log(`Updated items per page to ${count}`);

      // Wait until the table has exactly `count` rows
      await tableRows.first().waitFor({ state: "visible" }); // ensure at least one row shows up
      await this.page.waitForFunction((expectedCount) => {
        const rows = document.querySelectorAll("div.divTableBody > div.divTableRow");
        return rows.length === expectedCount;
      }, count);
    } catch (error) {
      console.error("Error setting items per page:", error);
    }
  }

  // Helper to get current number of rows
  async getNumberOfRows() {
    return await this.page.locator("div.divTableBody > div.divTableRow").count();
  }

  async getCurrentPageNumber() {
    try {
      const locator = this.currentPageNumber(); // fresh locator
      await locator.waitFor({ state: "visible" }); // wait until it's visible

      // Wait until the text content is a valid number
      await this.page.waitForTimeout(100); // tiny pause to let it update
      let text;
      for (let i = 0; i < 10; i++) {
        // retry up to ~1 second
        text = (await locator.textContent())?.trim();
        if (text && !isNaN(Number(text))) {
          break;
        }
        await this.page.waitForTimeout(100);
      }

      const num = Number(text);
      if (isNaN(num)) {
        throw new Error("Could not get current page number");
      }
      console.log("Current page number:", num);
      return num;
    } catch (error) {
      console.error("Error getting current page number:", error);
      return null;
    }
  }

  async getItemsPerPage() {
    return Number(await this.itemsPerPageInput.inputValue());
  }

  async getTotalPages() {
    const buttons = await this.pageButtons.allTextContents();
    return buttons.length;
  }

  async waitForPagination(expectedPage) {
    try {
      await this.page.waitForSelector(`li.page-item.active > button.page-link:text("${expectedPage}")`, {
        state: "visible",
        timeout: 5000,
      });
      console.log("Pagination updated to page", expectedPage);
    } catch (error) {
      console.error("Error waiting for pagination update:", error);
    }
  }
}
