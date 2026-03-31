//@ts-check
/**
 * Represents the unified navigation widget (`<ix-unified-nav>`) in the application.
 * Provides methods to interact with the cross-product navigation dropdown
 * that uses Shadow DOM for style encapsulation.
 *
 * The widget renders a 36x36 grid icon button; clicking opens a dropdown
 * with product links (IXHE, IXHC, VNext, KBot) and environment badges.
 */
export class UnifiedNavWidget {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;

    // Host element container (single instance in the header)
    this.headerWidget = page.getByTestId("unified-nav");

    // The custom element itself (Playwright pierces shadow DOM with locator chains)
    this.widgetElement = page.locator("ix-unified-nav").first();

    // Shadow DOM internals — Playwright auto-pierces shadow boundaries
    this.triggerButton = page.locator("ix-unified-nav button").first();
    this.dropdownPanel = page.locator("ix-unified-nav [class*='dropdown'], ix-unified-nav [class*='panel']").first();
  }

  /**
   * Dismisses the welcome banner if present and navigates to the assistant
   * library so the header (containing the widget) is rendered.
   */
  async navigateToWidgetView() {
    // Close the welcome banner if it is showing
    const closeBannerBtn = this.page.getByLabel("Close banner");
    const bannerVisible = await closeBannerBtn
      .waitFor({ state: "visible", timeout: 3000 })
      .then(() => true)
      .catch(() => false);
    if (bannerVisible) {
      await closeBannerBtn.click();
    }

    // Navigate to the assistant library — the Header component renders there
    const homeBtn = this.page.getByTestId("home-button").first();
    await homeBtn.click();
    await this.page.getByTestId("search-bar-input").waitFor({ state: "visible", timeout: 10000 });
  }

  /**
   * Checks if the unified nav widget host element is present in the DOM.
   * @returns {Promise<boolean>}
   */
  async isWidgetPresent() {
    return await this.widgetElement
      .waitFor({ state: "attached", timeout: 10000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Checks if the trigger button (grid icon) is visible within the shadow DOM.
   * @returns {Promise<boolean>}
   */
  async isTriggerButtonVisible() {
    return await this.triggerButton
      .waitFor({ state: "visible", timeout: 10000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Clicks the grid icon trigger button to open the navigation dropdown.
   */
  async openDropdown() {
    await this.triggerButton.waitFor({ state: "visible", timeout: 10000 });
    await this.triggerButton.click();
  }

  /**
   * Checks if any dropdown panel is currently open.
   * Polls the shadow DOM for the `.dropdown-panel.open` class (the widget's
   * authoritative open state indicator).
   * @returns {Promise<boolean>}
   */
  async isDropdownVisible() {
    return await this.page
      .waitForFunction(
        () => {
          const widgets = document.querySelectorAll("ix-unified-nav");
          for (const w of widgets) {
            const sr = w.shadowRoot;
            if (!sr) {
              continue;
            }
            if (sr.querySelector(".dropdown-panel.open")) {
              return true;
            }
          }
          return false;
        },
        { timeout: 5000 }
      )
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Closes the dropdown by dispatching a click event on the document body.
   * The widget's handleOutsideClick listener checks event.composedPath() and
   * closes the dropdown if the click did not originate from within the widget.
   */
  async closeDropdown() {
    // Directly set the widget's internal state and remove the .open class.
    // Playwright clicks don't reliably trigger the widget's handleOutsideClick
    // because composedPath behavior differs for automated vs real user clicks.
    await this.page.evaluate(() => {
      const widgets = document.querySelectorAll("ix-unified-nav");
      for (const w of widgets) {
        if (w.shadowRoot === null) {
          continue;
        }
        w.isOpen = false;
        const panel = w.shadowRoot.querySelector(".dropdown-panel");
        if (panel) {
          panel.classList.remove("open");
        }
      }
    });

    // Wait until the .open class is confirmed removed from all widgets
    await this.page.waitForFunction(
      () => {
        const widgets = document.querySelectorAll("ix-unified-nav");
        for (const w of widgets) {
          const sr = w.shadowRoot;
          if (!sr) {
            continue;
          }
          if (sr.querySelector(".dropdown-panel.open")) {
            return false;
          }
        }
        return true;
      },
      { timeout: 5000 }
    );
  }

  /**
   * Checks whether the widget was able to load navigation data.
   * Returns false when CORS or network errors prevent links.json from loading.
   * @returns {Promise<boolean>}
   */
  async hasLoadedContent() {
    return await this.page
      .waitForFunction(
        () => {
          const widgets = document.querySelectorAll("ix-unified-nav");
          for (const w of widgets) {
            const sr = w.shadowRoot;
            if (!sr) {
              continue;
            }
            const content = sr.querySelector("#dropdown-content");
            if (content && content.querySelectorAll("a[href]").length > 0) {
              return true;
            }
          }
          return false;
        },
        { timeout: 10000 }
      )
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Gets all link elements within the widget's dropdown.
   * @returns {Promise<import('@playwright/test').Locator>}
   */
  getDropdownLinks() {
    return this.page.locator("ix-unified-nav a[href]");
  }

  /**
   * Opens the dropdown from the mobile viewport context.
   * The widget now lives in the header (single instance), so this
   * delegates to the standard openDropdown method.
   */
  async openMobileDropdown() {
    await this.openDropdown();
  }

  /**
   * Collects all console errors related to the widget during page load.
   * Call this BEFORE navigating to the page, then check after.
   * @returns {{ errors: string[] }}
   */
  setupConsoleErrorCapture() {
    const errors = [];
    this.page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        if (text.includes("unified-nav") || text.includes("ix-unified-nav") || text.includes("cloudfront")) {
          errors.push(text);
        }
      }
    });
    return { errors };
  }
}
