import { BaseApiClient } from "../base.client";
import { Endpoints } from "./endpoints";

/**
 * Client for handling message-related API requests.
 */
export class MessagesClient extends BaseApiClient {
  /**
   * Initializes the MessagesClient with a given context.
   * @param {Object} context - The request or test context.
   */
  constructor(context) {
    super();
    this.context = context;
  }

  /**
   * Retrieves messages using a conversation ID.
   * @param {string} id - The conversation ID.
   * @returns {Promise<Object>} The response from the API.
   */
  async getMessage(id) {
    return this.makeRequest("get", Endpoints.messages.getByConvId(id));
  }

  /**
   * Creates a new message.
   * @param {Object} params - The message parameters.
   * @param {string} params.text - The message text.
   * @param {string} [params.sender="User"] - The sender of the message.
   * @param {string} [params.parentMessageId] - Parent message ID.
   * @param {string} [params.model="gpt-4o"] - The model used.
   * @param {string} params.conversationId - Conversation ID.
   * @returns {Promise<Object>} The response from the API.
   */
  async createNewMessage({
    text,
    sender = "User",
    parentMessageId = "00000000-0000-0000-0000-000000000000",
    model = "gpt-4o",
    conversationId,
  }) {
    const payload = {
      text,
      sender,
      isCreatedByUser: true,
      parentMessageId,
      messageId: crypto.randomUUID(),
      error: false,
      conversationId,
      model,
      endpoint: "assistants",
      isContinued: false,
    };

    return this.makeRequest("post", Endpoints.messages.getByConvId(conversationId), payload);
  }

  /**
   * Creates a new message intended to simulate an error (though error flag is false).
   * @param {Object} params - The message parameters.
   * @param {string} params.text - The message text.
   * @param {string} [params.sender="User"] - The sender of the message.
   * @param {string} [params.parentMessageId] - Parent message ID.
   * @param {string} params.model - The model used.
   * @param {string} params.conversationId - Conversation ID.
   * @returns {Promise<Object>} The response from the API.
   */
  async createNewErrorMessage({
    text,
    sender = "User",
    parentMessageId = "00000000-0000-0000-0000-000000000000",
    model,
    conversationId,
  }) {
    const payload = {
      text,
      sender,
      isCreatedByUser: true,
      parentMessageId,
      messageId: crypto.randomUUID(),
      error: false,
      conversationId,
      model,
      endpoint: "assistants",
      isContinued: false,
    };

    return this.makeRequest("post", Endpoints.messages.getByConvId(conversationId), payload);
  }

  /**
   * Retrieves a specific message using conversation and message IDs.
   * @param {string} conversationId - The conversation ID.
   * @param {string} messageId - The message ID.
   * @returns {Promise<Object>} The response from the API.
   */
  async getConvMessID(conversationId, messageId) {
    return this.makeRequest("get", Endpoints.messages.getByConvMessId(conversationId, messageId));
  }

  /**
   * Deletes a specific message using conversation and message IDs.
   * @param {string} conversationId - The conversation ID.
   * @param {string} messageId - The message ID.
   * @returns {Promise<Object>} The response from the API.
   */
  async deleteMessID(conversationId, messageId) {
    return this.makeRequest("delete", Endpoints.messages.getByConvMessId(conversationId, messageId));
  }

  /**
   * Makes a POST request to a specific message endpoint using conversation and message IDs.
   * @param {string} conversationId - The conversation ID.
   * @param {string} messageId - The message ID.
   * @returns {Promise<Object>} The response from the API.
   */
  async postConvMessID(conversationId, messageId) {
    return this.makeRequest("post", Endpoints.messages.getByConvMessId(conversationId, messageId));
  }
}
