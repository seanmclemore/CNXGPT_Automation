import { BaseApiClient } from "../base.client";
import { Endpoints } from "./endpoints";
import { feedbackSchema } from "../../schemas/feedback.schema";

/**
 * Client for handling feedback-related API requests.
 * Requires ENABLE_USER_FEEDBACK=true in the target environment.
 */
export class FeedbackClient extends BaseApiClient {
  /**
   * Initializes the FeedbackClient with a given context.
   * @param {Object} context - The request or test context.
   */
  constructor(context) {
    super();
    this.context = context;
  }

  /**
   * Submits a new feedback record.
   * @param {Object} params - The feedback parameters.
   * @param {string} params.messageId - The ID of the message being rated.
   * @param {string} params.conversationId - The ID of the conversation.
   * @param {string} params.rating - The rating: 'good' or 'bad'.
   * @param {string} [params.feedbackText] - Optional comment (max 500 chars).
   * @param {string} [params.reason] - Reason category for 'bad' ratings.
   * @returns {Promise<{status: number, data: Object}>} The API response.
   */
  async submitFeedback({ messageId, conversationId, rating, feedbackText, reason }) {
    const payload = Object.fromEntries(
      Object.entries({ messageId, conversationId, rating, feedbackText, reason }).filter(([, v]) => v !== undefined)
    );
    return this.makeRequest("post", Endpoints.feedback.create, payload);
  }

  /**
   * Updates an existing feedback record.
   * @param {string} feedbackId - The ID of the feedback record to update.
   * @param {Object} params - Fields to update.
   * @param {string} [params.feedbackText] - Updated comment text.
   * @param {string} [params.reason] - Updated reason category.
   * @returns {Promise<{status: number, data: Object}>} The API response.
   */
  async updateFeedback(feedbackId, { feedbackText, reason } = {}) {
    return this.makeRequest("put", Endpoints.feedback.update(feedbackId), { feedbackText, reason });
  }

  /**
   * Retrieves feedback records for a given message ID.
   * @param {string} messageId - The message ID to query feedback for.
   * @returns {Promise<{status: number, data: Object|Array}>} The API response.
   */
  async getFeedbackByMessageId(messageId) {
    return this.makeRequest("get", Endpoints.feedback.getByMessageId(messageId));
  }

  /**
   * Deletes a feedback record by its ID.
   * @param {string} feedbackId - The feedback record ID to delete.
   * @returns {Promise<{status: number, data: Object}>} The API response.
   */
  async deleteFeedback(feedbackId) {
    return this.makeRequest("delete", Endpoints.feedback.delete(feedbackId));
  }

  /**
   * Validates a feedback response object against the feedback schema.
   * @param {Object} data - The feedback data to validate.
   * @throws {Error} If the data does not match the schema.
   */
  validateFeedbackSchema(data) {
    console.log("Validating feedback schema");
    this.validateSchema(data, feedbackSchema);
    console.log("Finished validating feedback schema");
  }
}
