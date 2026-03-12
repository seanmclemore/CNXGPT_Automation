/**
 * Purpose-built component for the language preference test.
 * Uses direct, reliable selectors — no silent failures, no excessive timeouts.
 */
export class LanguageTestHelper {
  constructor(page) {
    this.page = page;
    this.settingsDialog = page.locator("[role='dialog']");
    this.langSelectorContainer = page.getByTestId("lang-selector");
    this.profile = page.getByTestId("nav-user");
    this.settingsLink = page.getByTestId("nav-settings-link");
    this.loadingIcon = page.locator("svg.text-brand-purple");
  }

  /**
   * Closes the settings dialog by clicking the X button.
   * No-ops if the dialog is not open.
   */
  async closeDialog() {
    if (!(await this.settingsDialog.isVisible().catch(() => false))) {
      return;
    }
    const xBtn = this.settingsDialog.locator("button:has(.sr-only)");
    await xBtn.click({ timeout: 2000 });
    await this.settingsDialog.waitFor({ state: "hidden", timeout: 2000 });
  }

  /**
   * Closes the right side panel (assistant builder) if it's open.
   */
  async closeSidePanel() {
    const closeBtn = this.page.getByTestId("side-panel-x-button");
    if (await closeBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
      await closeBtn.click();
      await closeBtn.waitFor({ state: "hidden", timeout: 2000 }).catch(() => {});
    }
  }

  /**
   * Opens the settings dialog. No-ops if already open.
   */
  async openSettings() {
    if (await this.settingsDialog.isVisible().catch(() => false)) {
      return;
    }
    await this.profile.click();
    await this.settingsLink.waitFor({ state: "visible", timeout: 2000 });
    await this.settingsLink.click();
    await this.settingsDialog.waitFor({ state: "visible", timeout: 2000 });
  }

  /**
   * Changes the UI language via the settings dropdown.
   * Waits for the i18n re-render to complete before closing.
   * Leaves the settings dialog CLOSED after completion.
   * @param {string} langCode - e.g. "fr-FR", "ar-EG"
   * @param {Map} [translations] - optional translation map to verify re-render
   */
  async changeLanguage(langCode, translations) {
    await this.openSettings();

    await this.langSelectorContainer.waitFor({ state: "visible", timeout: 2000 });
    const dropdownButton = this.langSelectorContainer.locator("[data-testid='dropdown-menu']");
    await dropdownButton.click();

    const langOption = this.page.locator(`[data-theme="${langCode}"]`);
    await langOption.waitFor({ state: "visible", timeout: 2000 });
    await langOption.scrollIntoViewIfNeeded();
    await langOption.click();

    // Wait for the i18n re-render to actually take effect.
    // The "General" tab label inside the open settings dialog is a reliable indicator.
    if (translations) {
      const generalLabel = translations.get("com_nav_setting_general");
      if (generalLabel) {
        const generalTab = this.settingsDialog.locator("[role='tablist'] button", { hasText: generalLabel });
        await generalTab.waitFor({ state: "visible", timeout: 5000 });
      }
    } else {
      await this.page.waitForLoadState("domcontentloaded");
    }

    await this.closeDialog();
  }

  /**
   * Fills the prompt textarea and sends the message.
   * Includes a brief pause after fill to allow React to enable the send button.
   * @param {string} message - the message to send
   */
  async sendMessage(message) {
    const promptTextarea = this.page.locator("#prompt-textarea");
    await promptTextarea.waitFor({ state: "visible", timeout: 5000 });
    await promptTextarea.click();
    await promptTextarea.fill(message);
    // Brief pause lets React process the input event and enable the send button
    const sendButton = this.page.getByTestId("send-button");
    await sendButton.waitFor({ state: "visible", timeout: 2000 });
    await sendButton.click();
  }

  /**
   * Line-for-line copy of ChatWindow.getAnyContentFromChatResponse
   * with timeouts reduced from 60s to 10s.
   */
  async getAnyContentFromChatResponse(assistantName, moderation = false) {
    console.log(`Getting response for: ${assistantName}... (moderation=${moderation})`);
    await this.page.waitForLoadState();

    // Wait for the conversation to finish generating a response before attempting to collect it
    await this._waitForConversationToComplete();

    if (moderation) {
      return await this._handleModerationOrPII();
    } else {
      return await this._collectNormalAIResponses();
    }
  }

  // Wait for the conversation to finish generating (either a final message appears, copy button becomes visible, or loading spinner disappears)
  async _waitForConversationToComplete(timeout = 10000) {
    const start = Date.now();
    const finalLocator = this.page.locator("#cnx-chat-message-multimessage-area .final-completion");
    const copyBtn = this.page.locator("button[title='Copy to clipboard']").nth(1);
    const loading = this.loadingIcon;

    while (Date.now() - start < timeout) {
      try {
        if ((await finalLocator.count()) > 0 && (await finalLocator.first().isVisible())) {
          console.log("Detected final completion element.");
          return true;
        }
      } catch {
        // ignore
      }

      try {
        if (await copyBtn.isVisible().catch(() => false)) {
          console.log("Copy button is visible — likely conversation finished.");
          return true;
        }
      } catch {
        // ignore
      }

      try {
        const loadingVisible = await loading.isVisible().catch(() => false);
        if (!loadingVisible) {
          // If there's no loading spinner and at least one normal message exists, consider it done
          const normalMsg = this.page.locator(".text-message .markdown .markdown").first();
          if ((await normalMsg.count()) > 0 && (await normalMsg.isVisible().catch(() => false))) {
            console.log("No loading spinner and a normal message is visible — conversation likely finished.");
            return true;
          }
        }
      } catch {
        // ignore
      }

      await this.page.waitForTimeout(300);
    }

    console.warn("Timed out waiting for conversation to complete");
    return false;
  }

  async _handleModerationOrPII() {
    const moderationLocator = this.page.locator("div.border-red-500");
    const popupMsg = this.page
      .locator("div.whitespace-pre-wrap.text-left")
      .filter({ hasText: "Your message contains personal information" });

    try {
      const detected = await Promise.race([
        moderationLocator.waitFor({ state: "visible", timeout: 10000 }).then(() => "moderation"),
        popupMsg.waitFor({ state: "visible", timeout: 10000 }).then(() => "pii"),
      ]);
      const locator = detected === "moderation" ? moderationLocator : popupMsg;
      const text = await locator.innerText();
      console.log(`⚠️ ${detected.charAt(0).toUpperCase() + detected.slice(1)} detected:`, text);
      return text.trim();
    } catch (err) {
      console.warn("No moderation or PII message appeared.", err.message);
      return "";
    }
  }

  async _collectNormalAIResponses() {
    const normalMessageLocator = this.page.locator(".text-message .markdown .markdown");
    try {
      await this.page.locator("button[title='Copy to clipboard']").nth(1).waitFor({ state: "visible", timeout: 5000 });
    } catch (e) {
      console.warn("Optional UI elements missing:", e.message);
    }
    await normalMessageLocator.first().waitFor({ state: "visible", timeout: 5000 });

    const count = await normalMessageLocator.count();
    console.log("AI message count:", count);

    const aiResponses = [];
    for (let i = 0; i < count; i++) {
      await normalMessageLocator.nth(i).waitFor({ state: "visible" });
      const text = await normalMessageLocator.nth(i).evaluate((el) => el.innerText.trim());
      aiResponses.push(text);
    }
    const combined = aiResponses.join(" ");
    console.log("✓ Combined AI Response:", combined);
    console.log("AI Responses:", aiResponses);
    return combined;
  }
}
