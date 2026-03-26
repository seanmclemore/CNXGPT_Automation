/**
 * VNext Chat API client for E2E testing.
 *
 * Contains only VNext-specific operations (SSE chat streaming, abort).
 * For assistant CRUD and model listing, use AssistantsClient and ModelsClient
 * which are wired as separate fixtures in vnext.fixture.js.
 */
import { BaseApiClient } from "../base.client.js";
import { Endpoints } from "./endpoints.js";

export class VNextChatClient extends BaseApiClient {
  constructor(context) {
    super();
    this.context = context;
  }

  /**
   * Send a chat message via the VNext chat API (SSE streaming).
   * Uses context.fetch() directly to avoid retryRequest's JSON-parse attempt on SSE bodies.
   * Returns { status, data } where data is the raw SSE text.
   * @param {object} chatPayload - Chat request body
   * @returns {Promise<{status: number, data: string}>}
   */
  async sendChatMessage(chatPayload) {
    const response = await this.context.fetch(Endpoints.assistants.chat, {
      method: "POST",
      data: chatPayload,
      timeout: 120_000, // 2 min — SSE streams exceed the 30s context default
    });
    return {
      status: response.status(),
      data: await response.text(),
    };
  }

  /**
   * Abort an active chat stream.
   * @param {string} abortKey - Typically the conversationId
   * @param {string} [endpoint="assistants"] - Endpoint name
   * @returns {Promise<import('@playwright/test').APIResponse>}
   */
  async abortChat(abortKey, endpoint = "assistants") {
    return this.context.post(Endpoints.assistants.abort, {
      data: { abortKey, endpoint },
    });
  }

  /**
   * Build a standard VNext chat request payload.
   * @param {object} params
   * @param {string} params.text - User message
   * @param {string} params.model - Model name (e.g., "gpt-4o")
   * @param {string} params.assistantId - Assistant ID
   * @param {object} [params.options] - Additional overrides
   * @returns {object} Chat request body
   */
  static buildChatPayload({ text, model, assistantId, options = {} }) {
    return {
      text,
      sender: "User",
      isCreatedByUser: true,
      parentMessageId: options.parentMessageId || "00000000-0000-0000-0000-000000000000",
      messageId: crypto.randomUUID(),
      responseMessageId: crypto.randomUUID(),
      error: false,
      model,
      assistant_id: assistantId,
      endpoint: "assistants",
      isContinued: options.isContinued || false,
      ...(options.conversationId && { conversationId: options.conversationId }),
      ...(options.thread_id && { thread_id: options.thread_id }),
      instructions: options.instructions || null,
      promptPrefix: options.promptPrefix || null,
      files: options.files || [],
    };
  }
}
