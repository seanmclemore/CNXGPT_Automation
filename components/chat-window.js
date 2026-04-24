//@ts-check

import { AssistantLibrary } from "./assistant-library";

/**
 * Represents the window section of the chat, where the user can see the actual conversation.
 * Provides methods to interact with elements within this window.
 */
const { Header } = require("../components/header");
const { Prompt } = require("../components/prompt");
const { LeftSideMenu } = require("../components/left-side-menu");
const { RightSideMenu } = require("../components/right-side-menu");

const path = require("path");

export class ChatWindow {
  constructor(page) {
    this.page = page;
    this.header = new Header(this.page);
    this.assstantLibrary = new AssistantLibrary(this.page);
    this.prompt = new Prompt(this.page);
    this.leftMenu = new LeftSideMenu(this.page);
    this.rightMenu = new RightSideMenu(this.page);
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.browserWebsite = page.getByRole("button", {
      name: "Ran browsewebsite",
    });
    this.goodResponseThumbsUp = page.locator('button[title="Good response"]');
    this.poorResponseThumbsDown = page.locator('button[title="Poor response"]');
    this.editThumbsUp = page.locator('button[title="Poor response"]');
    this.chatUploadBtn = page.locator("#cnx-chatview-container .flex input");
    this.alertMsg = page.getByRole("alert");
    this.loadingIcon = page.locator("svg.text-brand-purple");
    this.thinkingIndicator = page.locator(".thinking-pulse-dot, .thinking-dots");
    this.spinner = page.locator(".animate-spin");
    this.userMessages = page.getByTestId("user-message-container");
    this.aiMessages = page.getByTestId("assistant-message-container");
    this.aiMessageContent = page.getByTestId("assistant-message-content");
    this.normalMessageLocator = page.locator(".text-message .markdown .markdown");
    this.readAloud = page.getByRole("button", { name: "Read aloud" });
    this.readAloudBtn = this.readAloud.first();
    this.readStopBtn = page.getByRole("button", { name: "Stop" }).first();
    this.readAloudTwoBtn = page.locator('button[title="Read aloud"]').last();
    this.readStopTwoBtn = page.getByRole("button", { name: "Stop" }).last();
    this.cxDefaultTitle = page
      .locator("div.text-token-text-secondary.max-w-md.text-center.text-xl.font-normal")
      .first();
    this.downloadLink = page
      .locator(
        '#cnx-chat-message-view a[download], #cnx-chat-message-view a[href*="sandbox"], p.mb-2.whitespace-pre-wrap > a[target="_blank"]'
      )
      .first();
    // Feedback UI (IXHS-7515)
    this.messageFeedback = page.getByTestId("message-feedback");
    this.feedbackThumbsUp = page.getByTestId("feedback-thumbs-up");
    this.feedbackThumbsDown = page.getByTestId("feedback-thumbs-down");
    this.feedbackPanel = page.getByTestId("feedback-panel");
    this.feedbackChips = page.getByTestId("feedback-chips");
    this.feedbackComment = page.getByTestId("feedback-comment");
    this.feedbackSubmit = page.getByTestId("feedback-submit");
    this.feedbackCancel = page.getByTestId("feedback-cancel");
    // RAG Confidence & Sources locators
    this.confidenceIndicator = page.getByTestId("confidence-indicator");
    this.confidenceBadge = page.getByTestId("confidence-badge");
    this.confidenceWarning = page.getByTestId("confidence-warning");
    this.sourceList = page.getByTestId("source-list");
    this.sourceListToggle = page.getByTestId("source-list-toggle");
    this.sourceListItems = page.getByTestId("source-list-items");

    this.header.setPage(this.page);
    this.prompt.setPage(this.page);
    this.leftMenu.setPage(this.page);
    this.rightMenu.setPage(this.page);
  }

  /**
   * Returns the user-message-content element inside the nth user message container.
   * Used by regression tests for IXHS-8430 to verify the user message identity
   * (icon and name) is preserved after a response is received.
   * @param {number} [index=0] - Zero-based index of the user message container.
   * @returns {import('@playwright/test').Locator}
   */
  getUserMessageContent(index = 0) {
    return this.userMessages.nth(index).getByTestId("user-message-content");
  }

  /**
   * Waits for the RAG confidence indicator to appear after an AI response.
   * @param {number} timeout - Max wait time in ms
   * @returns {Promise<boolean>} true if confidence indicator is visible
   */
  async isConfidenceIndicatorVisible(timeout = 60000) {
    try {
      await this.confidenceIndicator.first().waitFor({ state: "visible", timeout });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Gets the confidence badge text (e.g., "High Confidence", "Medium Confidence", "Low Confidence").
   * @returns {Promise<string>} The badge text
   */
  async getConfidenceBadgeText() {
    await this.confidenceBadge.first().waitFor({ state: "visible" });
    return await this.confidenceBadge.first().innerText();
  }

  /**
   * Checks if the low-confidence warning message is displayed.
   * @returns {Promise<boolean>} true if the warning is visible
   */
  async isLowConfidenceWarningVisible() {
    try {
      await this.confidenceWarning.first().waitFor({ state: "visible", timeout: 5000 });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Checks if the source list toggle is visible after an AI response.
   * @param {number} timeout - Max wait time in ms
   * @returns {Promise<boolean>} true if source list is visible
   */
  async isSourceListVisible(timeout = 60000) {
    try {
      await this.sourceListToggle.first().waitFor({ state: "visible", timeout });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Gets the source count from the toggle button text (e.g., "Sources (3)" → 3).
   * @returns {Promise<number>} The source count
   */
  async getSourceCount() {
    await this.sourceListToggle.first().waitFor({ state: "visible" });
    const text = await this.sourceListToggle.first().innerText();
    const match = text.match(/\((\d+)\)/);
    return match ? parseInt(match[1], 10) : 0;
  }

  /**
   * Expands the source list by clicking the toggle button.
   */
  async expandSourceList() {
    await this.sourceListToggle.first().waitFor({ state: "visible" });
    const isExpanded = await this.sourceListToggle.first().getAttribute("aria-expanded");
    if (isExpanded !== "true") {
      await this.sourceListToggle.first().click();
    }
    await this.sourceListItems.first().waitFor({ state: "visible" });
  }

  /**
   * Gets all source item texts from the expanded source list.
   * @returns {Promise<string[]>} Array of source item texts
   */
  async getSourceItemTexts() {
    await this.expandSourceList();
    const items = this.sourceListItems.first().locator("li");
    const count = await items.count();
    const texts = [];
    for (let i = 0; i < count; i++) {
      texts.push(await items.nth(i).innerText());
    }
    return texts;
  }

  /**
   * Checks if inline citation markers are present in the AI response.
   * The app's citationLinks.ts transforms [N] markers into <sup>N</sup>
   * elements, so we look for rendered <sup> elements in the message area
   * rather than searching raw text for [N] patterns.
   * @returns {Promise<number[]>} Array of citation numbers found
   */
  async getInlineCitationMarkers() {
    // Wait for the AI response to be fully rendered
    await this._collectNormalAIResponses();

    // citationLinks.ts renders [N] → <sup>N</sup> in the markdown output.
    // Use data-testid locator for the assistant message content area,
    // then find <sup> elements inside it (avoids fragile CSS class selectors).
    const sups = this.page.getByTestId("assistant-message-content").locator("sup");
    const count = await sups.count();
    const markers = [];
    for (let i = 0; i < count; i++) {
      const text = await sups.nth(i).innerText();
      const num = parseInt(text, 10);
      if (!isNaN(num)) {
        markers.push(num);
      }
    }

    // Fallback: also check raw text for [N] in case citationLinks didn't
    // process them (e.g. no matching citation data in the response).
    if (markers.length === 0) {
      const responseText = await this._collectNormalAIResponses();
      const matches = responseText.match(/\[(\d+)\]/g) || [];
      markers.push(...matches.map((m) => parseInt(m.replace(/[[\]]/g, ""), 10)));
    }

    return markers;
  }

  /**
   * Asynchronously retrieves and verifies website content based on a specified URL,
   * title, and text by interacting with a chat assistant interface.
   *
   * This method waits for the assistant's response to become visible, then clicks
   * on the assistant combobox button. It extracts JSON data from the response,
   * verifies the specified properties, and logs the results.
   *
   * @param {string} url - The expected URL to verify against the assistant's response.
   * @param {string} title - The expected title to verify against the assistant's response.
   * @param {string} text - The expected starting text to verify against the assistant's response.
   *
   * @returns {Promise<boolean>} - Returns `true` if all checks (URL, title, and text)
   *                               pass; otherwise, returns `false`.
   *
   * @throws {Error} - Throws an error if the JSON parsing fails or if the expected
   *                   elements are not found within the specified timeout.
   *
   */
  async browseWebsiteReturnContent(url, title, text) {
    await this.browserWebsite.waitFor({ state: "visible" });
    await this.browserWebsite.click();
    console.log("Clicked the assistant combobox button.");

    const divLocator = this.page
      .locator("div.max-h-32.overflow-y-auto.rounded-md.p-2.dark\\:bg-gray-700")
      .filter({ hasText: '"URL": "https://www.' });
    await divLocator.waitFor({ state: "visible" });

    const jsonText = await divLocator.innerText();
    console.log("text to verify: " + jsonText);
    const jsonObject = JSON.parse(jsonText);

    // Verify the required properties
    const urlCheck = jsonObject.URL === url;
    const titleCheck = jsonObject.TITLE === title;
    const textCheck = jsonObject.TEXT && jsonObject.TEXT.startsWith(text);
    console.log("Whole JSON Object:", JSON.stringify(jsonObject, null, 2));
    console.log("verified url: " + urlCheck);
    console.log("verified title: " + titleCheck);
    console.log("verified text: " + textCheck);

    return urlCheck && titleCheck && textCheck;
  }

  /**
   * Retrieves the content from a chat response for a given assistant by given text.
   *
   * This method searches for the specified text in the chat response for the provided assistant.
   * It waits for the element containing the text to become visible and extracts the inner text content.
   *
   * If the text is found, it logs and returns the content. If not, a warning is logged.
   * Errors encountered during the search process are also logged.
   *
   * @async
   * @param {string} assistantName - The name of the assistant for which to search the translation content.
   * @param {string} searchText - The text to search for in the chat response.
   * @returns {Promise<string>} - The inner text content of the found element, or an empty string if no text is found.
   * @author Sean Mclemore
   */
  async getContentFromChatResponse(assistantName, searchText) {
    let textContent = "";
    console.log("Searching for translation for: " + assistantName + "...");

    const lastSpanLocator = this.page.getByText(searchText).first();

    try {
      await lastSpanLocator.waitFor({ state: "visible" });

      const count = await lastSpanLocator.count();
      if (count > 0) {
        textContent = await lastSpanLocator.innerText();
        console.log("Text content found in span for " + assistantName + ": " + textContent);
      } else {
        console.warn("No text found for " + searchText);
      }
    } catch (error) {
      console.error("Error while searching for text:", error.message);
    }
    console.log("the text content is: " + textContent);
    return textContent;
  }

  /**
   * Retrieves all AI-generated responses from the chat interface associated with the specified assistant name.
   * Combines the visible text from the relevant elements into a single string.
   *
   * @param {string} assistantName - The name of the assistant for which to retrieve the chat responses.
   *                                 This parameter is used for logging purposes.
   * @param moderation
   * @param {object} [options]
   * @param {number} [options.timeout] - Override the default wait-for-completion timeout (ms).
   * @returns {Promise<string>} - A promise that resolves to a string containing the combined responses from the chat.
   */
  async getAnyContentFromChatResponse(assistantName, moderation = false, { timeout } = {}) {
    console.log(`Getting response for: ${assistantName}... (moderation=${moderation})`);
    await this.page.waitForLoadState();

    // Wait for the conversation to finish generating a response before attempting to collect it
    await this._waitForConversationToComplete(timeout);

    // If a moderation error appeared, the response has no normal content — use the moderation path
    // regardless of the moderation flag to avoid hanging on _collectNormalAIResponses
    const moderationError = this.page.locator("div.border-red-500");
    const isModerationVisible =
      (await moderationError.count()) > 0 &&
      (await moderationError
        .first()
        .isVisible()
        .catch(() => false));

    if (moderation || isModerationVisible) {
      return await this._handleModerationOrPII();
    } else {
      return await this._collectNormalAIResponses();
    }
  }

  /**
   * Waits for any loading indicator (thinking dots, progress circle, or spinner) to appear.
   * @param {number} timeout - Maximum wait time in ms.
   * @returns {Promise<string|null>} The type of indicator detected, or null if none appeared.
   */
  async waitForLoadingIndicator(timeout = 30000) {
    const detected = await Promise.race([
      this.thinkingIndicator
        .first()
        .waitFor({ state: "visible", timeout })
        .then(() => "thinking"),
      this.loadingIcon
        .first()
        .waitFor({ state: "visible", timeout })
        .then(() => "progress"),
      this.spinner
        .first()
        .waitFor({ state: "visible", timeout })
        .then(() => "spinner"),
    ]).catch(() => null);

    if (detected) {
      console.log(`Loading indicator detected: ${detected}`);
    } else {
      console.log("Loading indicator may have appeared and disappeared quickly");
    }
    return detected;
  }

  // Wait for the conversation to finish generating (either a final message appears, copy button becomes visible, or loading spinner disappears)
  async _waitForConversationToComplete(timeout = 120000) {
    const start = Date.now();
    const finalLocator = this.page.locator("#cnx-chat-message-multimessage-area .final-completion");
    const copyBtn = this.page.locator("button[title='Copy to clipboard']").nth(1);
    const loading = this.loadingIcon;
    const stopBtn = this.page.locator('[aria-label="Stop generating"]');
    let streamingStarted = false;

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
        const moderationError = this.page.locator("div.border-red-500");
        if (
          (await moderationError.count()) > 0 &&
          (await moderationError
            .first()
            .isVisible()
            .catch(() => false))
        ) {
          console.log("Moderation error element detected — response stopped by moderation.");
          return true;
        }
      } catch {
        // ignore
      }

      try {
        const stopVisible = await stopBtn.isVisible().catch(() => false);
        if (stopVisible) {
          streamingStarted = true;
        }

        const loadingVisible = await loading.isVisible().catch(() => false);
        if (!loadingVisible) {
          // If there's no loading spinner and at least one normal message exists, consider it done
          const normalMsg = this.page.locator(".text-message .markdown .markdown").first();
          if ((await normalMsg.count()) > 0 && (await normalMsg.isVisible().catch(() => false))) {
            console.log("No loading spinner and a normal message is visible — conversation likely finished.");
            return true;
          }

          // Streaming started (stop button was visible) and now it's gone — response is complete.
          // This handles Code Interpreter and other responses that don't use .text-message .markdown .markdown.
          if (streamingStarted && !stopVisible) {
            console.log("Streaming ended (stop button appeared then disappeared) — conversation complete.");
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
        moderationLocator.waitFor({ state: "visible", timeout: 60000 }).then(() => "moderation"),
        popupMsg.waitFor({ state: "visible", timeout: 60000 }).then(() => "pii"),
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

  /**
   * Waits until the Nth "Read aloud" button is visible, indicating the Nth AI response
   * has finished streaming. Call with the current read-aloud count before sending a
   * subsequent message to reliably gate on the new response completing.
   * @param {number} n - Zero-based index of the expected "Read aloud" button.
   * @param {number} [timeout=60000] - Maximum wait time in ms.
   * @returns {Promise<void>}
   */
  async waitForNthResponseComplete(n, timeout = 60000) {
    await this.readAloud.nth(n).waitFor({ state: "visible", timeout });
  }

  async _collectNormalAIResponses() {
    const normalMessageLocator = this.page.locator(".text-message .markdown .markdown");
    try {
      await this.readAloud.nth(1).waitFor({ state: "visible", timeout: 90000 });
      await this.page.locator("button[title='Copy to clipboard']").nth(1).waitFor({ state: "visible", timeout: 90000 });
    } catch (e) {
      console.warn("Optional UI elements missing:", e.message);
    }

    const hasNormalMessages = await normalMessageLocator
      .first()
      .waitFor({ state: "visible", timeout: 90000 })
      .then(() => true)
      .catch(() => false);

    if (!hasNormalMessages) {
      // Fallback for Code Interpreter and other response types that don't use
      // the .text-message .markdown .markdown structure.
      console.warn("Standard markdown locator not found; falling back to assistant-message-content");
      const lastContent = this.aiMessageContent.last();
      await lastContent.waitFor({ state: "visible", timeout: 10000 }).catch(() => {});
      // Ensure streaming has fully completed before reading the text
      await this.page
        .locator('[aria-label="Stop generating"]')
        .waitFor({ state: "detached", timeout: 30000 })
        .catch(() => {});
      const text = await lastContent.evaluate((el) => el.innerText.trim()).catch(() => "");
      console.log("✓ Fallback AI Response (assistant-message-content):", text);
      return text;
    }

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

  /**
   * Verifies the chat response based on the provided assistant, code, and search text.
   *
   * This method selects an assistant, enters a code snippet into a text area,
   * retrieves the chat response, and applies a specified assertion method to
   * verify the correctness of the response.
   *
   * @param {string} assistant - The name of the assistant to be selected for the test.
   * @param {string} code - The code snippet to be entered in the this.prompt.
   * @param {string|RegExp} searchText - The expected text or regular expression to search for in the chat response.
   * @param {Function} assertionMethod - A callback function that takes three parameters:
   *                                      actualText, searchText, and assistant. This function
   *                                      is used to assert that the actual response matches the expected criteria.
   *
   * @author Sean Mclemore
   *
   * @async
   */
  async verifyChatResponseByText(assistant, code, searchText, assertionMethod) {
    console.log(`Running test for: ${assistant} with code: ${code}`);
    //await this.header.selectAssistant(assistant);
    await this.assstantLibrary.selectAssistantFromLibrary(assistant);
    await this.prompt.enterTextInTextarea(code);
    // @ts-ignore
    const actualText = await this.getContentFromChatResponse(
      assistant,
      // @ts-ignore
      searchText
    );
    await assertionMethod(actualText, searchText);
  }

  /**
   * Verifies the chat response generated by the specified assistant.
   * It enters a provided query into a prompt and checks the resulting response against expected text.
   *
   * @param {string} assistant - The name of the assistant to select for the chat interaction.
   * @param {string} query - The query or input text to be entered into the chat this.prompt.
   * @param {RegExp} searchText - The expected text to verify against the actual chat response.
   * @param {function} assertionMethod - A callback function used for asserting the actual text against the expected text.
   *                                     This function should accept parameters (actualText, searchText, assistant).
   * @param customMessage
   * @param moderation
   * @returns {Promise<void>} - A promise that resolves when the verification process is complete.
   */
  async verifyChatResponse(assistant, query, searchText, assertionMethod, customMessage, moderation = false) {
    console.log(`verifyChatResponse: ${assistant} with query: ${query}, moderation=${moderation}`);

    await this.assstantLibrary.selectAssistantFromLibrary(assistant);
    await this.prompt.enterTextInTextarea(query);

    const actualText = await this.getAnyContentFromChatResponse(assistant, moderation);

    await assertionMethod(actualText, searchText, customMessage);
  }

  /**
   * Uploads a file and sends a message in the chat.
   *
   * @param {string} filePath - The path to the file to be uploaded.
   * @param {string} query - The message to be sent in the chat after the file is uploaded.
   * @author Ricci
   */
  async uploadFileAndEnterTextOnChat(filePath, query) {
    await this.uploadFileOnChat(filePath);
    await this.alertMsg.waitFor({ state: "visible" });
    await this.prompt.enterTextInTextarea(query);
    await this.readAloud.nth(1).waitFor({ state: "visible" });
  }

  async uploadFileOnChat(filePath, expectedMsg = "uploaded") {
    await this.chatUploadBtn.setInputFiles(filePath);
    const uploadingPopup = this.page.locator(`div.whitespace-pre-wrap.text-left:has-text("${expectedMsg}")`);
    await uploadingPopup.waitFor({ state: "visible" });
  }

  /**
   * Capture the response just by passing the PromptText as the parameter and
   * returns the captured response
   * @param {string} promptText - Capturing the prompt message in UI
   * @author Lalitha
   */
  async captureResponse(promptText) {
    try {
      await this.readAloud.nth(1).waitFor({ state: "visible" });
      const linkResponse = await this.page.getByText(promptText);
      const capturedText = await linkResponse.innerText(); // Capture the text
      console.log(capturedText);
      return capturedText;
    } catch (error) {
      console.error("Error finding chat response:", error); // Log the error
    }
  }

  /**
   * Selects an assistant and sends a message in the chat.
   *
   * @param {string} assistant - The assistant to be selected.
   * @param {string} message - The message to be sent to the assistant.
   * @author Sean Mclemore
   */
  async sendMessageToAssistant(assistant, message) {
    // await this.header.selectAssistant(assistant);
    await this.assstantLibrary.selectAssistantFromLibrary(assistant);
    await this.prompt.enterTextInTextarea(message);
  }

  /**
   * Validates that an image is visible in the chat message view after a request is made.
   *
   * @param {number} timeout - The timeout duration for waiting for the image to be visible (in milliseconds).
   *
   * @throws {Error} Throws an error if the image is not visible within the timeout.
   * @author Sean Mclemore
   */
  async validateGeneratedImage(timeout = 60000) {
    console.log("waiting for image progress bar to complete..");
    console.log("progress bar completed...");
    const imageLocator = this.page.locator("#cnx-chat-message-view button img");
    try {
      console.log("Verifying image is being generated");
      await imageLocator.waitFor({ state: "visible", timeout });
      const isVisible = await imageLocator.isVisible();
      console.log("Image status: " + isVisible);
      return isVisible;
    } catch (error) {
      console.error(`Error while checking visibility of image. Error: ${error.message}`);
      return false;
    }
  }

  async selectAssistantAndUploadFile(assistant, filePath, text) {
    await this.assstantLibrary.selectAssistantFromLibrary(assistant);
    await this.uploadFileOnChat(filePath);
    const fileName = path.basename(filePath);
    console.log(fileName);
    await this.alertMsg.waitFor({ state: "visible", timeout: 10000 });
    await this.prompt.enterTextInTextarea(text);
  }

  /**
   * This method verifies if an assistant's name is visible on the page.
   * It performs the following actions:
   * 1. Locates the element containing the assistant's name within a div with specific text styling.
   * 2. Waits for the element to become visible.
   * 3. Returns a boolean indicating whether the assistant's name is visible.
   *
   * @param {string} assistantName - The name of the assistant to verify visibility for.
   * @returns {Promise<boolean>} A promise that resolves to a boolean indicating whether the assistant's name is visible.
   *
   * @author Sean McLemore
   */
  async verifyAssistantNameIsVisible(assistantName) {
    const assistant = this.page
      .locator("h3.line-clamp-1.text-lg.font-medium.leading-none.text-white", {
        hasText: assistantName,
      })
      .first();
    await assistant.waitFor({ state: "visible" });
    return assistant.isVisible();
  }

  /**
   * Selects a preconfigured assistant by clicking on its card.
   * Waits for the page to load, ensures the assistant is visible,
   * and clicks on the card with the given assistant name.
   *
   * @async
   * @param {string} assistantName - The name of the preconfigured assistant to select.
   *
   * @example
   * await selectPreconfiguredAssistant('SmartPlan');
   *
   * @author Sean McLemore
   */
  async selectPreconfiguredAssistant(assistantName) {
    await this.page.waitForLoadState("domcontentloaded");

    await this.page.waitForLoadState("networkidle");
    const preconfiguredAssistant = this.page.locator("div[data-testid='assistant-card']", {
      hasText: assistantName,
    });
    await preconfiguredAssistant.first().click();
    console.log("Clicked the preconfigured assistant.");
  }

  /**
   * Verifies if a preconfigured assistant with the given name is visible on the page.
   * Searches for the assistant by name and returns `true` if found, otherwise returns `false`.
   *
   * @async
   * @param {string} assistantName - The name of the preconfigured assistant to verify.
   * @returns {Promise<boolean>} Resolves to `true` if the assistant is found and visible, `false` otherwise.
   *
   * @example
   * const isAssistantVisible = await verifyAssistantName('SmartPlan');
   *
   * @author Sean McLemore
   */
  async verifyAssistantName(assistantName) {
    try {
      const assistantNameLbl = this.page.locator("div.text-center.text-2xl.font-medium.dark\\:text-white", {
        hasText: assistantName,
      });
      await assistantNameLbl.waitFor({ state: "visible" });
      return await assistantNameLbl.isVisible();
    } catch (error) {
      console.log("Preconfigured assistant was not selected: " + error);
      return false;
    }
  }

  /**
   * Shares feedback on a chat response
   * @param {boolean} isGoodFeedback - true for good response, false for poor response
   * @param {string} feedbackMessage - message to enter into the textarea
   * @param {string[]} [reasonCodes] - reason codes to select for negative feedback (e.g. ["incorrect", "not_relevant"])
   * @returns {boolean} - true if confirmation icon appears, false otherwise
   */
  async shareFeedback(isGoodFeedback, feedbackMessage = "Automated feedback", reasonCodes = []) {
    if (isGoodFeedback) {
      await this.goodResponseThumbsUp.waitFor({ state: "visible", timeout: 10000 });
      await this.goodResponseThumbsUp.click();
    } else {
      await this.poorResponseThumbsDown.waitFor({ state: "visible", timeout: 10000 });
      await this.poorResponseThumbsDown.click();
    }

    // Select reason codes for negative feedback (chips are only shown for bad rating)
    if (!isGoodFeedback && reasonCodes.length > 0) {
      for (const code of reasonCodes) {
        const reasonChip = this.page.locator(`[data-testid="feedback-chip-${code}"], [data-reason="${code}"]`);
        await reasonChip.first().waitFor({ state: "visible", timeout: 5000 });
        await reasonChip.first().click({ force: true });
        console.log(`Selected reason code: ${code}`);
      }
    }

    // Wait for feedback textarea
    await this.feedbackComment.last().waitFor({ state: "visible", timeout: 10000 });
    await this.feedbackComment.last().fill(feedbackMessage);

    // Submit feedback
    await this.feedbackSubmit.last().waitFor({ state: "visible", timeout: 10000 });
    await this.feedbackSubmit.last().click();

    // Confirmation check
    if (isGoodFeedback) {
      const greenThumbIcon = this.page.locator("svg.text-green-600");
      await greenThumbIcon.waitFor({ state: "visible", timeout: 15000 });
      return await greenThumbIcon.isVisible();
    } else {
      const redThumbIcon = this.page.locator("svg.text-red-600");
      await redThumbIcon.waitFor({ state: "visible", timeout: 15000 });
      return await redThumbIcon.isVisible();
    }
  }

  /**
   * Checks whether feedback buttons (thumbs up/down) are visible on the page.
   * @param {number} [timeout=5000] - Maximum time to wait in milliseconds
   * @returns {Promise<boolean>} True if feedback buttons are visible
   */
  async isFeedbackUIVisible(timeout = 5000) {
    try {
      await this.goodResponseThumbsUp.first().waitFor({ state: "visible", timeout });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Checks whether the feedback confirmation icon (green or red thumb) is visible,
   * indicating that feedback was previously submitted.
   * @returns {Promise<{hasPositive: boolean, hasNegative: boolean}>}
   */
  async getFeedbackState() {
    const greenThumb = this.page.locator(
      "svg.text-green-600, button[title='Good response'].text-green-600, [data-testid='feedback-thumbs-up'].text-green-600"
    );
    const redThumb = this.page.locator(
      "svg.text-red-600, button[title='Poor response'].text-red-600, [data-testid='feedback-thumbs-down'].text-red-600"
    );
    const hasPositive = await greenThumb
      .first()
      .isVisible()
      .catch(() => false);
    const hasNegative = await redThumb
      .first()
      .isVisible()
      .catch(() => false);
    return { hasPositive, hasNegative };
  }

  /**
   * Checks whether a moderation error message is visible in the chat.
   * @param {RegExp} [pattern=/flagged|blocked|moderation/i] - Regex pattern to match moderation error text
   * @param {number} [timeout=10000] - Maximum time to wait in milliseconds
   * @returns {Promise<boolean>} True if a moderation error is visible
   */
  async isModerationErrorVisible(pattern = /flagged|blocked|moderation/i, timeout = 10000) {
    const moderationError = this.page.locator("div.whitespace-pre-wrap.text-left").filter({ hasText: pattern });
    return await moderationError
      .waitFor({ state: "visible", timeout })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Checks whether a PII moderation warning is visible in the chat.
   * @param {number} [timeout=10000] - Maximum time to wait in milliseconds
   * @returns {Promise<boolean>} True if a PII warning is visible
   */
  async isPiiWarningVisible(timeout = 10000) {
    const piiWarning = this.page
      .locator("div.whitespace-pre-wrap.text-left")
      .filter({ hasText: "Your message contains personal information" });
    return await piiWarning
      .waitFor({ state: "visible", timeout })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Returns the first download link visible in the AI response area.
   * @param {number} [timeout=10000] - Maximum time to wait for a link to appear.
   * @returns {Promise<import('@playwright/test').Locator>} The download link locator.
   */
  async getDownloadLink(timeout = 10000) {
    await this.downloadLink.waitFor({ state: "visible", timeout });
    return this.downloadLink;
  }

  /**
   * Clicks the download link in the AI response and saves the file.
   * @param {string} savePath - Full path to save the downloaded file.
   * @param {number} [timeout=15000] - Maximum time to wait for the download link.
   * @returns {Promise<string>} The saved file path.
   */
  async downloadFileFromChat(savePath, timeout = 15000) {
    const link = await this.getDownloadLink(timeout);
    const downloadPromise = this.page.waitForEvent("download");
    await link.click();
    const download = await downloadPromise;
    await download.saveAs(savePath);
    console.log(`Downloaded file saved to: ${savePath}`);
    return savePath;
  }

  // ─── Feedback UI (IXHS-7515) ──────────────────────────────────────────────

  /**
   * Hovers over the last AI message container to trigger group-hover CSS,
   * making the feedback thumb buttons visible.
   * @returns {Promise<void>}
   */
  async hoverLastAIMessage() {
    await this.aiMessages.last().hover();
  }

  /**
   * Checks whether the ENABLE_USER_FEEDBACK feature is active in the current
   * environment by probing for the presence of a feedback container in the DOM.
   * Call this only after at least one AI message has been rendered.
   * @param {number} [timeout=5000]
   * @returns {Promise<boolean>}
   */
  async isFeedbackFeatureEnabled(timeout = 5000) {
    return await this.messageFeedback
      .first()
      .waitFor({ state: "attached", timeout })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Hovers the last AI message and clicks the thumbs-up button.
   * Uses force:true to bypass CSS opacity-0 at desktop breakpoints.
   * @returns {Promise<void>}
   */
  async clickThumbsUp() {
    await this.hoverLastAIMessage();
    await this.feedbackThumbsUp.last().click({ force: true });
  }

  /**
   * Hovers the last AI message and clicks the thumbs-down button.
   * Uses force:true to bypass CSS opacity-0 at desktop breakpoints.
   * @returns {Promise<void>}
   */
  async clickThumbsDown() {
    await this.hoverLastAIMessage();
    await this.feedbackThumbsDown.last().click({ force: true });
  }

  /**
   * Returns true when the feedback panel on the last AI message is open.
   * Checks the aria-hidden attribute (false = open, true = closed).
   * @returns {Promise<boolean>}
   */
  async isFeedbackPanelOpen() {
    const ariaHidden = await this.feedbackPanel.last().getAttribute("aria-hidden");
    return ariaHidden === "false";
  }

  /**
   * Counts the number of reason chip buttons currently rendered in the DOM.
   * Each chip has a data-testid prefixed with "feedback-chip-".
   * @returns {Promise<number>}
   */
  async getFeedbackChipCount() {
    return await this.page.locator("[data-testid^='feedback-chip-']").count();
  }

  /**
   * Clicks a specific reason chip by its category value.
   * @param {string} chipValue - One of: incorrect, not_relevant, outdated, not_enough_detail, other
   * @returns {Promise<void>}
   */
  async clickFeedbackChip(chipValue) {
    await this.page.getByTestId(`feedback-chip-${chipValue}`).click({ force: true });
  }

  /**
   * Clicks the Submit button on the feedback panel.
   * @returns {Promise<void>}
   */
  async submitFeedback() {
    await this.feedbackSubmit.last().click();
  }

  /**
   * Returns true if the thumbs-up button on the last AI message is in the
   * active (highlighted) state, indicated by the text-green-600 CSS class.
   * @returns {Promise<boolean>}
   */
  async isFeedbackThumbsUpActive() {
    const classes = await this.feedbackThumbsUp.last().getAttribute("class");
    return (classes ?? "").includes("text-green-600");
  }

  /**
   * Returns true if the thumbs-down button on the last AI message is in the
   * active (highlighted) state, indicated by the text-red-600 CSS class.
   * @returns {Promise<boolean>}
   */
  async isFeedbackThumbsDownActive() {
    const classes = await this.feedbackThumbsDown.last().getAttribute("class");
    return (classes ?? "").includes("text-red-600");
  }
}
