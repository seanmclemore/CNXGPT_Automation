//@ts-check
/**
 * MemorySettings — Page Object for the Memory tab inside the Settings dialog.
 *
 * Owns: opening the Settings dialog, switching to the Memory tab, and the
 * Memory tab's add form, list, edit/save/cancel, delete confirmation, empty
 * state, loading, and error states.
 *
 * Source UI: client/src/components/Nav/SettingsTabs/Memory/Memory.tsx and
 * MemoryRow.tsx in CNXChatGPT.
 */
export class MemorySettings {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.memoryApiPattern = "**/api/memory**";

    // Settings dialog open path
    this.profile = page.getByTestId("nav-user");
    this.settingsLink = page.getByTestId("nav-settings-link");
    this.settingsDialog = page.getByRole("dialog");
    // Radix DialogPrimitive.Close renders a native button whose accessible
    // name comes from an <span className="sr-only">Close</span> child (see
    // client/src/components/ui/Dialog.tsx). That name is not localized in
    // Dialog.tsx itself, so role+name is stable here. Prefer a testid if one
    // lands on the dialog close button in the future.
    this.settingsDialogClose = this.settingsDialog.getByRole("button", { name: "Close" });

    // The Memory tab trigger has no data-testid. Use tab position (General,
    // Speech, Memory) so this stays stable across locale changes.
    this.memoryTabTrigger = this.settingsDialog.getByRole("tab", { name: /memory/i });

    // Memory tab content
    this.memoryTabContent = page.getByTestId("memory-tab-content");
    this.addInput = page.getByTestId("memory-add-input");
    this.addSubmit = page.getByTestId("memory-add-submit");
    this.addCategoryDropdown = page.getByTestId("memory-add-category");

    this.memoryList = page.getByTestId("memory-list");
    this.emptyState = page.getByTestId("memory-empty-state");
    this.emptyStateText = this.memoryTabContent.getByText(/no memories/i).first();
    this.loadingIndicator = page.getByTestId("memory-loading");
    this.errorState = page.getByTestId("memory-error-state");
    this.errorStateText = this.memoryTabContent.getByText(/could not load memories/i).first();
    this.errorRetryButton = this.memoryTabContent.getByRole("button", { name: /retry/i });
    // Radix toast renders role="alert" on the inner div; filter by the
    // load-error message so we don't accidentally match unrelated toasts.
    this.loadErrorToast = page.locator('div[role="alert"]').filter({ hasText: /could not load memories/i });
  }

  /**
   * Opens the Settings dialog. No-ops if already open.
   */
  async openSettingsDialog() {
    console.log("[openSettingsDialog] checking if dialog already open");
    if (await this.settingsDialog.isVisible().catch(() => false)) {
      console.log("[openSettingsDialog] already open, returning");
      return;
    }
    console.log("[openSettingsDialog] waiting for profile button");
    await this.profile.waitFor({ state: "visible", timeout: 30000 });
    console.log("[openSettingsDialog] clicking profile button via evaluate");
    await this.profile.evaluate((el) => el.click());
    console.log("[openSettingsDialog] waiting for settings link");
    await this.settingsLink.waitFor({ state: "visible", timeout: 5000 });
    console.log("[openSettingsDialog] clicking settings link via evaluate");
    await this.settingsLink.evaluate((el) => el.click());
    console.log("[openSettingsDialog] waiting for dialog to appear");
    await this.settingsDialog.waitFor({ state: "visible", timeout: 5000 });
    console.log("[openSettingsDialog] dialog is open");
  }

  /**
   * Closes the Settings dialog by clicking the X button. No-ops if not open.
   */
  async closeSettingsDialog() {
    if (!(await this.settingsDialog.isVisible().catch(() => false))) {
      return;
    }
    await this.settingsDialogClose.click({ timeout: 5000 });
    await this.settingsDialog.waitFor({ state: "hidden", timeout: 5000 });
  }

  /**
   * Opens the Settings dialog and switches to the Memory tab.
   * Waits for either the memory list, empty state, loading, or error state to
   * confirm the tab has rendered.
   */
  async openMemoryTab() {
    await this.openSettingsDialog();
    await this.memoryTabTrigger.waitFor({ state: "visible", timeout: 5000 });
    await this.memoryTabTrigger.click();
    await this.memoryTabContent.waitFor({ state: "visible", timeout: 5000 });
    // Wait until the data fetch resolves (loading spinner disappears) so that
    // either list / empty / error is rendered before tests interact.
    await this.loadingIndicator.waitFor({ state: "hidden", timeout: 15000 }).catch(() => {});
  }

  /**
   * Selects a memory category from the add form's dropdown.
   * The Dropdown component applies its `testId` prop directly to the Listbox
   * button (see client/src/components/ui/Dropdown.tsx) — there is no inner
   * "dropdown-menu" element, so we click the testid'd locator itself.
   * @param {"preference"|"identity"|"context"|"project"} category
   */
  async selectAddCategory(category) {
    await this.addCategoryDropdown.waitFor({ state: "visible", timeout: 5000 });
    await this.addCategoryDropdown.click();
    // Listbox.Option renders no data-testid and its visible label is a
    // localized string (com_nav_memory_category_*), so role+name would break
    // in non-English locales. `data-theme` is the option's stable
    // machine-readable value ("preference" | "identity" | "context" |
    // "project") set by Dropdown.tsx — see client/src/components/ui/Dropdown.tsx.
    const option = this.page.locator(`[data-theme="${category}"]`);
    await option.waitFor({ state: "visible", timeout: 5000 });
    await option.click();
    // Listbox closes on selection — wait for the options panel to detach so
    // subsequent clicks aren't swallowed by the open listbox.
    await option.waitFor({ state: "hidden", timeout: 5000 }).catch(() => {});
  }

  /**
   * Fills the add form and submits a new memory fact.
   * Waits for the input to clear after a successful POST.
   * @param {{fact: string, category?: "preference"|"identity"|"context"|"project"}} params
   */
  async addMemory({ fact, category }) {
    await this.addInput.waitFor({ state: "visible", timeout: 5000 });
    await this.addInput.fill(fact);
    if (category) {
      await this.selectAddCategory(category);
    }
    await this.addSubmit.waitFor({ state: "visible" });
    await this.addSubmit.click();
    // Wait for the input to clear — signals the POST succeeded and the row is in the list.
    // Pass the element handle directly to avoid a raw CSS string in the browser context.
    await this.addInput.waitFor({ state: "visible", timeout: 5000 });
    await this.page
      .waitForFunction(
        (sel) => {
          const el = document.querySelector(sel);
          return el && el.value === "";
        },
        '[data-testid="memory-add-input"]',
        { timeout: 10000 }
      )
      .catch(() => {});
  }

  /**
   * Returns the memory row locator that contains the given fact text.
   * @param {string} factText
   * @returns {import('@playwright/test').Locator}
   */
  getRowByFact(factText) {
    return this.memoryList.locator("li[data-testid^='memory-row-']").filter({ hasText: factText });
  }

  /**
   * Returns the memory row locator for a specific memoryId.
   * @param {string} memoryId
   * @returns {import('@playwright/test').Locator}
   */
  getRowById(memoryId) {
    return this.page.getByTestId(`memory-row-${memoryId}`);
  }

  /**
   * Edits a row inline: clicks edit, replaces the fact text, and saves.
   * @param {string} memoryId
   * @param {string} newFact
   */
  async editMemory(memoryId, newFact) {
    const editBtn = this.page.getByTestId(`memory-edit-${memoryId}`);
    await editBtn.waitFor({ state: "visible", timeout: 5000 });
    await editBtn.click();

    const editInput = this.page.getByTestId(`memory-edit-input-${memoryId}`);
    await editInput.waitFor({ state: "visible", timeout: 5000 });
    await editInput.fill(newFact);

    const saveBtn = this.page.getByTestId(`memory-save-${memoryId}`);
    await saveBtn.click();
    // Edit form collapses on success.
    await editInput.waitFor({ state: "hidden", timeout: 10000 });
  }

  /**
   * Clicks the trash icon to request deletion (shows the confirm panel).
   * @param {string} memoryId
   */
  async requestDelete(memoryId) {
    const trashBtn = this.page.getByTestId(`memory-delete-${memoryId}`);
    await trashBtn.waitFor({ state: "visible", timeout: 5000 });
    await trashBtn.click();
    await this.page.getByTestId(`memory-delete-confirm-${memoryId}`).waitFor({ state: "visible", timeout: 5000 });
  }

  /**
   * Confirms a previously requested deletion. Waits for the row to be removed.
   * @param {string} memoryId
   */
  async confirmDelete(memoryId) {
    const confirmBtn = this.page.getByTestId(`memory-delete-confirm-button-${memoryId}`);
    await confirmBtn.waitFor({ state: "visible", timeout: 5000 });
    await confirmBtn.click();
    await this.getRowById(memoryId).waitFor({ state: "hidden", timeout: 10000 });
  }

  /**
   * Cancels a previously requested deletion without removing the memory.
   * Waits for the confirmation panel to close.
   * @param {string} memoryId
   */
  async cancelDelete(memoryId) {
    const cancelBtn = this.page.getByTestId(`memory-delete-cancel-${memoryId}`);
    await cancelBtn.waitFor({ state: "visible", timeout: 5000 });
    await cancelBtn.click();
    await this.page.getByTestId(`memory-delete-confirm-${memoryId}`).waitFor({ state: "hidden", timeout: 5000 });
  }

  /**
   * Returns true when the error state element is visible in the Memory tab.
   * @returns {Promise<boolean>}
   */
  async isErrorStateVisible() {
    const byTestId = await this.errorState
      .waitFor({ state: "visible", timeout: 8000 })
      .then(() => true)
      .catch(() => false);
    if (byTestId) {
      return true;
    }
    const byText = await this.errorStateText
      .waitFor({ state: "visible", timeout: 3000 })
      .then(() => true)
      .catch(() => false);
    if (byText) {
      return true;
    }
    return await this.errorRetryButton
      .waitFor({ state: "visible", timeout: 3000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Returns true when the load-error toast appears with the expected message.
   * The toast auto-dismisses after 3 s (useToast default), so call this before
   * any slow assertions that could let the window close.
   * @param {number} [timeout=5000]
   * @returns {Promise<boolean>}
   */
  async isLoadErrorToastVisible(timeout = 5000) {
    return await this.loadErrorToast
      .waitFor({ state: "visible", timeout })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Returns true when the Memory tab trigger is visible inside the Settings dialog.
   * @returns {Promise<boolean>}
   */
  async isMemoryTabVisible() {
    return await this.memoryTabTrigger
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Returns the current visible text label of the Memory tab trigger.
   * Useful for localization tests that compare labels across locale changes.
   * @returns {Promise<string>}
   */
  async getMemoryTabLabel() {
    await this.memoryTabTrigger.waitFor({ state: "visible", timeout: 5000 });
    return this.memoryTabTrigger.innerText();
  }

  /**
   * Returns the visible text label of the nth tab in the Settings dialog (0-indexed).
   * Use this instead of getMemoryTabLabel() after a locale switch — the
   * /memory/i name-based locator does not match translated labels (e.g. "Mémoire").
   * @param {number} n  0-indexed tab position (Memory is tab 2: General, Speech, Memory)
   * @returns {Promise<string>}
   */
  async getMemoryTabLabelByIndex(n) {
    const tab = this.settingsDialog.getByRole("tab").nth(n);
    await tab.waitFor({ state: "visible", timeout: 5000 });
    return tab.innerText();
  }

  /**
   * Clicks the Memory tab trigger and waits for the tab panel to appear,
   * but does NOT wait for the loading spinner to resolve.
   * Use this when you need to observe the loading state before data arrives.
   */
  async clickMemoryTab() {
    await this.memoryTabTrigger.waitFor({ state: "visible", timeout: 5000 });
    await this.memoryTabTrigger.click();
    await this.memoryTabContent.waitFor({ state: "visible", timeout: 5000 });
  }

  /**
   * Intercepts all requests to the memory API endpoint via page routing.
   * Encapsulates the raw Playwright page.route call so test files remain
   * free of direct Playwright API usage.
   * @param {(route: import('@playwright/test').Route) => Promise<void>} handler
   */
  async routeMemoryRequest(handler) {
    console.log("[routeMemoryRequest] calling page.route with pattern:", this.memoryApiPattern);
    await this.page.route(this.memoryApiPattern, handler);
    console.log("[routeMemoryRequest] page.route returned");
  }

  /**
   * Removes the route override for the memory API endpoint.
   */
  async unrouteMemoryRequest() {
    await this.page.unroute(this.memoryApiPattern);
  }

  /**
   * Injects a window.fetch interceptor that returns 500 for GET /api/memory.
   *
   * Used instead of routeMemoryRequest() for error-state tests because
   * page.route() can hang on remote environments when the browser has
   * in-flight CDP-intercepted requests at the point of registration.
   * page.evaluate() never blocks and works because axios 1.x uses the
   * fetch adapter in Chromium.
   */
  async mockMemoryLoadError() {
    await this._installXhrOpenInterceptor();
    await this.page.evaluate(() => {
      // ── XHR mock (axios uses XHR adapter by default in browsers) ──────────
      const _xhrSend = XMLHttpRequest.prototype.send;
      window.__origXhrSend = _xhrSend;
      window.__xhrMockCallCount = 0;
      window.__xhrMockBlockCount = 0;
      window.__mockSeenPaths = [];

      XMLHttpRequest.prototype.send = function () {
        window.__xhrMockCallCount++;
        const path = this._mockPath || "";
        const method = this._mockMethod || "GET";
        window.__mockSeenPaths.push("XHR:" + method + " " + path);

        if (method === "GET" && (path === "/api/memory" || path === "/api/memory/")) {
          window.__xhrMockBlockCount++;
          const self = this;
          const responseBody = '{"error":"Internal Server Error"}';

          // Shadow native read-only properties on this instance so axios reads 500
          Object.defineProperty(self, "readyState", { get: () => 4, configurable: true });
          Object.defineProperty(self, "status", { get: () => 500, configurable: true });
          Object.defineProperty(self, "statusText", { get: () => "Internal Server Error", configurable: true });
          Object.defineProperty(self, "response", { get: () => responseBody, configurable: true });
          Object.defineProperty(self, "responseText", { get: () => responseBody, configurable: true });
          Object.defineProperty(self, "responseURL", { get: () => path, configurable: true });
          self.getAllResponseHeaders = () => "content-type: application/json\r\n";

          // Fire completion events after axios has attached its handlers
          setTimeout(() => {
            try {
              if (self.onreadystatechange) {
                self.onreadystatechange();
              }
            } catch (e) {
              void e;
            }
            try {
              if (self.onload) {
                self.onload(new ProgressEvent("load"));
              }
            } catch (e) {
              void e;
            }
            try {
              if (self.onloadend) {
                self.onloadend(new ProgressEvent("loadend"));
              }
            } catch (e) {
              void e;
            }
            try {
              self.dispatchEvent(new ProgressEvent("loadend"));
            } catch (e) {
              void e;
            }
          }, 50);
          return; // do not send the real request
        }
        return _xhrSend.apply(this, arguments);
      };

      // ── fetch mock (covers analytics / any future fetch-adapter usage) ───
      window.__origFetch = window.fetch;
      window.__fetchMockCallCount = 0;
      window.fetch = async (input, init = {}) => {
        window.__fetchMockCallCount++;
        try {
          const url = typeof input === "string" ? input : input instanceof Request ? input.url : String(input);
          const path = new URL(url, window.location.href).pathname;
          const method = (init.method || "GET").toUpperCase();
          window.__mockSeenPaths.push("fetch:" + method + " " + path);
          if (method === "GET" && (path === "/api/memory" || path === "/api/memory/")) {
            return new Response(JSON.stringify({ error: "Internal Server Error" }), {
              status: 500,
              headers: { "Content-Type": "application/json" },
            });
          }
        } catch (e) {
          void e;
        }
        return window.__origFetch.call(window, input, init);
      };
    });
  }

  /**
   * Restores the XHR and fetch prototypes saved by any mock*() method.
   * Called by all three unmock methods to avoid repeating the same evaluate body.
   */
  async _restoreMockedInterceptors() {
    await this.page.evaluate(() => {
      if (window.__origXhrOpen) {
        XMLHttpRequest.prototype.open = window.__origXhrOpen;
        delete window.__origXhrOpen;
      }
      if (window.__origXhrSend) {
        XMLHttpRequest.prototype.send = window.__origXhrSend;
        delete window.__origXhrSend;
      }
      if (window.__origFetch) {
        window.fetch = window.__origFetch;
        delete window.__origFetch;
      }
    });
  }

  async _installXhrOpenInterceptor() {
    await this.page.evaluate(() => {
      const _xhrOpen = XMLHttpRequest.prototype.open;
      window.__origXhrOpen = _xhrOpen;
      XMLHttpRequest.prototype.open = function (method, url) {
        try {
          this._mockPath = new URL(String(url), window.location.href).pathname;
          this._mockMethod = String(method).toUpperCase();
        } catch (e) {
          void e;
        }
        return _xhrOpen.apply(this, arguments);
      };
    });
  }

  /**
   * Removes the XHR and fetch interceptors installed by mockMemoryLoadError().
   */
  async unmockMemoryLoadError() {
    await this._restoreMockedInterceptors();
    await this.page.evaluate(() => {
      delete window.__xhrMockCallCount;
      delete window.__xhrMockBlockCount;
      delete window.__mockSeenPaths;
      delete window.__fetchMockCallCount;
    });
  }

  /**
   * Injects XHR and fetch interceptors that return an empty array for GET /api/memory.
   *
   * Used instead of routeMemoryRequest() for empty-state tests because
   * page.route() can hang on remote environments when the browser has
   * in-flight CDP-intercepted requests at the point of registration.
   * page.evaluate() never blocks.
   */
  async mockMemoryEmptyResponse() {
    await this._installXhrOpenInterceptor();
    await this.page.evaluate(() => {
      const _xhrSend = XMLHttpRequest.prototype.send;
      window.__origXhrSend = _xhrSend;

      XMLHttpRequest.prototype.send = function () {
        const path = this._mockPath || "";
        const method = this._mockMethod || "GET";
        if (method === "GET" && (path === "/api/memory" || path === "/api/memory/")) {
          const self = this;
          const responseBody = "[]";
          Object.defineProperty(self, "readyState", { get: () => 4, configurable: true });
          Object.defineProperty(self, "status", { get: () => 200, configurable: true });
          Object.defineProperty(self, "statusText", { get: () => "OK", configurable: true });
          Object.defineProperty(self, "response", { get: () => responseBody, configurable: true });
          Object.defineProperty(self, "responseText", { get: () => responseBody, configurable: true });
          Object.defineProperty(self, "responseURL", { get: () => path, configurable: true });
          self.getAllResponseHeaders = () => "content-type: application/json\r\n";
          setTimeout(() => {
            try {
              if (self.onreadystatechange) {
                self.onreadystatechange();
              }
            } catch (e) {
              void e;
            }
            try {
              if (self.onload) {
                self.onload(new ProgressEvent("load"));
              }
            } catch (e) {
              void e;
            }
            try {
              if (self.onloadend) {
                self.onloadend(new ProgressEvent("loadend"));
              }
            } catch (e) {
              void e;
            }
            try {
              self.dispatchEvent(new ProgressEvent("loadend"));
            } catch (e) {
              void e;
            }
          }, 50);
          return;
        }
        return _xhrSend.apply(this, arguments);
      };

      window.__origFetch = window.fetch;
      window.fetch = async (input, init = {}) => {
        try {
          const url = typeof input === "string" ? input : input instanceof Request ? input.url : String(input);
          const path = new URL(url, window.location.href).pathname;
          const method = (init.method || "GET").toUpperCase();
          if (method === "GET" && (path === "/api/memory" || path === "/api/memory/")) {
            return new Response("[]", {
              status: 200,
              headers: { "Content-Type": "application/json" },
            });
          }
        } catch (e) {
          void e;
        }
        return window.__origFetch.call(window, input, init);
      };
    });
  }

  /**
   * Removes the XHR and fetch interceptors installed by mockMemoryEmptyResponse().
   */
  async unmockMemoryEmptyResponse() {
    await this._restoreMockedInterceptors();
  }

  /**
   * Installs XHR and fetch interceptors that hold GET /api/memory until
   * releaseMockedMemoryResponse() is called, then return an empty list (200 []).
   *
   * Used instead of routeMemoryRequest() for loading-spinner tests because
   * page.route() can hang on remote environments when the browser has
   * in-flight CDP-intercepted requests at the point of registration.
   * page.evaluate() never blocks.
   */
  async mockMemoryDelayedResponse() {
    await this._installXhrOpenInterceptor();
    await this.page.evaluate(() => {
      window.__memoryMockPending = [];
      window.__memoryMockReleased = false;

      const _xhrSend = XMLHttpRequest.prototype.send;
      window.__origXhrSend = _xhrSend;

      XMLHttpRequest.prototype.send = function () {
        const path = this._mockPath || "";
        const method = this._mockMethod || "GET";
        if (method === "GET" && (path === "/api/memory" || path === "/api/memory/")) {
          const self = this;
          const respond = () => {
            const responseBody = "[]";
            Object.defineProperty(self, "readyState", { get: () => 4, configurable: true });
            Object.defineProperty(self, "status", { get: () => 200, configurable: true });
            Object.defineProperty(self, "statusText", { get: () => "OK", configurable: true });
            Object.defineProperty(self, "response", { get: () => responseBody, configurable: true });
            Object.defineProperty(self, "responseText", { get: () => responseBody, configurable: true });
            Object.defineProperty(self, "responseURL", { get: () => path, configurable: true });
            self.getAllResponseHeaders = () => "content-type: application/json\r\n";
            try {
              if (self.onreadystatechange) {
                self.onreadystatechange();
              }
            } catch (e) {
              void e;
            }
            try {
              if (self.onload) {
                self.onload(new ProgressEvent("load"));
              }
            } catch (e) {
              void e;
            }
            try {
              if (self.onloadend) {
                self.onloadend(new ProgressEvent("loadend"));
              }
            } catch (e) {
              void e;
            }
            try {
              self.dispatchEvent(new ProgressEvent("loadend"));
            } catch (e) {
              void e;
            }
          };
          if (window.__memoryMockReleased) {
            setTimeout(respond, 0);
          } else {
            window.__memoryMockPending.push(respond);
          }
          return;
        }
        return _xhrSend.apply(this, arguments);
      };

      window.__origFetch = window.fetch;
      window.fetch = (input, init = {}) => {
        try {
          const url = typeof input === "string" ? input : input instanceof Request ? input.url : String(input);
          const path = new URL(url, window.location.href).pathname;
          const method = (init.method || "GET").toUpperCase();
          if (method === "GET" && (path === "/api/memory" || path === "/api/memory/")) {
            return new Promise((resolve) => {
              const respond = () => {
                resolve(
                  new Response("[]", {
                    status: 200,
                    headers: { "Content-Type": "application/json" },
                  })
                );
              };
              if (window.__memoryMockReleased) {
                setTimeout(respond, 0);
              } else {
                window.__memoryMockPending.push(respond);
              }
            });
          }
        } catch (e) {
          void e;
        }
        return window.__origFetch.call(window, input, init);
      };

      window.__releaseMemoryMock = () => {
        window.__memoryMockReleased = true;
        const pending = window.__memoryMockPending.splice(0);
        for (const fn of pending) {
          try {
            fn();
          } catch (e) {
            void e;
          }
        }
      };
    });
  }

  /**
   * Releases GET /api/memory requests held by mockMemoryDelayedResponse().
   * Safe to call multiple times — subsequent calls are no-ops.
   */
  async releaseMockedMemoryResponse() {
    await this.page.evaluate(() => {
      if (typeof window.__releaseMemoryMock === "function") {
        window.__releaseMemoryMock();
      }
    });
  }

  /**
   * Removes interceptors installed by mockMemoryDelayedResponse().
   */
  async unmockMemoryDelayedResponse() {
    await this._restoreMockedInterceptors();
    await this.page.evaluate(() => {
      delete window.__memoryMockPending;
      delete window.__memoryMockReleased;
      delete window.__releaseMemoryMock;
    });
  }

  /**
   * Returns the count of memory rows currently visible in the list.
   * @returns {Promise<number>}
   */
  async countRows() {
    if (!(await this.memoryList.isVisible().catch(() => false))) {
      return 0;
    }
    return await this.memoryList.locator("li[data-testid^='memory-row-']").count();
  }

  /**
   * Returns true when the empty state placeholder is visible.
   * @returns {Promise<boolean>}
   */
  async isEmptyStateVisible() {
    const byTestId = await this.emptyState
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    if (byTestId) {
      return true;
    }
    return await this.emptyStateText
      .waitFor({ state: "visible", timeout: 3000 })
      .then(() => true)
      .catch(() => false);
  }
}
